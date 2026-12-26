import { demoMode } from '../demoMode';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, Button } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { siteAuditApi } from '../features/site-audit/api/siteAuditApi';
import { useAuditEvents } from '../features/site-audit/hooks/useAuditEvents';
import { useWebsites } from '../contexts/WebsiteContext';
import HeroLauncher from '../features/site-audit/components/HeroLauncher';
import AuditHistoryList from '../features/site-audit/components/AuditHistoryList';
import AuditDetails from '../features/site-audit/components/AuditDetails';
import LighthouseReportPage from '../features/site-audit/components/LighthouseReportPage';

export default function SiteAuditPage() {
  const { auditId, runId } = useParams();
  const navigate = useNavigate();
  const { selectedDomainId } = useWebsites();

  const client = useQueryClient();
  const historyKey = ['audit-history', selectedDomainId];
  const [detailsInitialTab, setDetailsInitialTab] = useState('issues');
  const { data: audits = [], isLoading: loading, isError, refetch: fetchAudits } = useQuery({
    queryKey: historyKey,
    queryFn: () => siteAuditApi.listAudits({ limit: 50, projectId: selectedDomainId }),
    enabled: !auditId && Boolean(selectedDomainId),
  });

  useAuditEvents(siteAuditApi.getAllAuditsStreamUrl(selectedDomainId), {
    enabled: !auditId,
    onEvent: (evt) => {
      if (!evt || evt.type === 'connected') return;
      if (
        evt.type === 'audit.started' ||
        evt.type === 'audit.completed' ||
        evt.type === 'audit.failed' ||
        evt.type === 'audit.cancelled'
      ) {
        client.invalidateQueries({ queryKey: ['billing'] });
        fetchAudits();
        return;
      }
      if (evt.auditId) {
        client.setQueryData(historyKey, (prev = []) =>
          prev.map((a) =>
            a.id === evt.auditId
              ? {
                  ...a,
                  status: evt.status ?? a.status,
                  currentPhase: evt.currentPhase ?? a.currentPhase,
                  pagesCrawled: evt.pagesCrawled ?? a.pagesCrawled,
                  pagesTotal: evt.pagesTotal ?? a.pagesTotal,
                }
              : a
          )
        );
      }
    },
  });

  const handleStartAudit = async (payload) => {
    const res = await siteAuditApi.startAudit({
      ...payload,
      projectId: selectedDomainId,
    });
    client.invalidateQueries({ queryKey: ['billing'] });
    client.invalidateQueries({ queryKey: ['overview-audits'] });
    if (res?.auditId) {
      navigate(`/audit/${encodeURIComponent(res.auditId)}`);
    }
  };

  const handleCancelAudit = async (id) => {
    await siteAuditApi.cancelAudit(id).catch(() => {});
    fetchAudits();
  };

  const handleDeleteAudit = async (id) => {
    await siteAuditApi.deleteAudit(id).catch(() => {});
    if (auditId === id) navigate('/audit');
    fetchAudits();
  };

  if (auditId && runId) {
    return (
      <LighthouseReportPage
        auditId={auditId}
        runId={runId}
        onBack={() => {
          setDetailsInitialTab('lighthouse');
          navigate(`/audit/${encodeURIComponent(auditId)}`);
        }}
      />
    );
  }

  if (auditId) {
    return (
      <AuditDetails
        key={`${auditId}:${detailsInitialTab}`}
        auditId={auditId}
        initialTab={detailsInitialTab}
        onBack={() => {
          navigate('/audit');
        }}
        onOpenLighthouseReport={(targetAuditId, targetRunId) =>
          navigate(`/audit/${encodeURIComponent(targetAuditId)}/lighthouse/${encodeURIComponent(targetRunId)}`)
        }
      />
    );
  }

  return (
    <Stack spacing={3}>
      {demoMode ? <Button href="/register">Sign up to run an audit</Button> : <HeroLauncher key={selectedDomainId} onStarted={handleStartAudit} />}
      {isError ? <Button onClick={() => fetchAudits()}>Retry loading audit history</Button> : <AuditHistoryList
        audits={audits}
        loading={loading}
        onOpen={(id) => navigate(`/audit/${encodeURIComponent(id)}`)}
        onCancel={handleCancelAudit}
        onDelete={demoMode ? undefined : handleDeleteAudit}
        onRefresh={() => fetchAudits()}
      />}
    </Stack>
  );
}
