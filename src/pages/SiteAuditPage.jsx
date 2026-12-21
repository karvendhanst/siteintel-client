import { useCallback, useEffect, useState } from 'react';
import { Stack } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { siteAuditApi } from '../features/site-audit/api/siteAuditApi';
import { useAuditEvents } from '../features/site-audit/hooks/useAuditEvents';
import { useWebsites } from '../contexts/WebsiteContext';
import HeroLauncher from '../features/site-audit/components/HeroLauncher';
import AuditHistoryList from '../features/site-audit/components/AuditHistoryList';
import AuditWorkspace from '../features/site-audit/components/AuditWorkspace';
import LighthouseReportPage from '../features/site-audit/components/LighthouseReportPage';

export default function SiteAuditPage() {
  const { auditId, runId } = useParams();
  const navigate = useNavigate();
  const { selectedDomainId } = useWebsites();

  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState('issues');

  const fetchAudits = useCallback(async () => {
    try {
      const list = await siteAuditApi.listAudits({ limit: 50 });
      setAudits(Array.isArray(list) ? list : []);
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAudits();
  }, [fetchAudits]);

  useAuditEvents(siteAuditApi.getAllAuditsStreamUrl(), {
    enabled: !auditId,
    onEvent: (evt) => {
      if (!evt || evt.type === 'connected') return;
      if (
        evt.type === 'audit.started' ||
        evt.type === 'audit.completed' ||
        evt.type === 'audit.failed' ||
        evt.type === 'audit.cancelled'
      ) {
        fetchAudits();
        return;
      }
      if (evt.auditId) {
        setAudits((prev) =>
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
      projectId: selectedDomainId || undefined,
    });
    await fetchAudits();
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
          setWorkspaceInitialTab('lighthouse');
          navigate(`/audit/${encodeURIComponent(auditId)}`);
        }}
      />
    );
  }

  if (auditId) {
    return (
      <AuditWorkspace
        key={`${auditId}:${workspaceInitialTab}`}
        auditId={auditId}
        initialTab={workspaceInitialTab}
        onBack={() => {
          navigate('/audit');
          fetchAudits();
        }}
        onOpenLighthouseReport={(targetAuditId, targetRunId) =>
          navigate(`/audit/${encodeURIComponent(targetAuditId)}/lighthouse/${encodeURIComponent(targetRunId)}`)
        }
      />
    );
  }

  return (
    <Stack spacing={3}>
      <HeroLauncher onStarted={handleStartAudit} />
      <AuditHistoryList
        audits={audits}
        loading={loading}
        onOpen={(id) => navigate(`/audit/${encodeURIComponent(id)}`)}
        onCancel={handleCancelAudit}
        onDelete={handleDeleteAudit}
        onRefresh={fetchAudits}
      />
    </Stack>
  );
}
