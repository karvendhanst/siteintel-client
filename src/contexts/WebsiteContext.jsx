import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { domainsApi } from '../services/domainsApi';

export const WebsiteContext = createContext(null);

export const WebsiteProvider = ({ children }) => {
  const { data, isError, isLoading, refetch } = useQuery({
    queryKey: ['domains', 'list'],
    queryFn: () => domainsApi.list(),
    staleTime: 30_000,
  });

  const websites = useMemo(() => {
    const raw = data?.data?.domains || data?.data || data?.domains || [];
    return Array.isArray(raw) ? raw : [];
  }, [data]);

  const verified = useMemo(() => websites.filter(w =>
    w.isActive && w.verificationStatus === 'verified'
  ), [websites]);
  const [preferred, selectWebsite] = useState(() =>
    localStorage.getItem('siteintel_selected_domain') || ''
  );
  const selectedWebsite = verified.find(w => w.domainId === preferred) || verified[0];
  const selectedDomainId = selectedWebsite?.domainId;
  useEffect(() => {
    if (selectedDomainId) {
      localStorage.setItem('siteintel_selected_domain', selectedDomainId);
      if (preferred !== selectedDomainId) selectWebsite(selectedDomainId);
    }
  }, [selectedDomainId, preferred]);

  return (
    <WebsiteContext.Provider
      value={{
        websites,
        verified,
        selectedDomainId,
        selectedWebsite,
        selectWebsite,
        websiteError: isError,
        loadingWebsites: isLoading,
        refreshWebsites: refetch,
      }}
    >
      {children}
    </WebsiteContext.Provider>
  );
};

export const useWebsites = () => {
  const ctx = useContext(WebsiteContext);
  if (!ctx) throw new Error('useWebsites must be used inside WebsiteProvider');
  return ctx;
};
