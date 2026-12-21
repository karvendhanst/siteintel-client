import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { domainsApi } from '../services/domainsApi';

const WebsiteContext = createContext(null);

export const WebsiteProvider = ({ children }) => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['siteintel-domains'],
    queryFn: () => domainsApi.list(),
    staleTime: 30_000,
  });

  const websites = useMemo(() => {
    const raw = data?.data?.domains || data?.data || data?.domains || [];
    return Array.isArray(raw) ? raw : [];
  }, [data]);

  const [selectedDomainId, setSelectedDomainId] = useState(() =>
    localStorage.getItem('siteintel_selected_domain') || ''
  );

  useEffect(() => {
    if (!websites.length) return;
    const exists = websites.some((w) => w.domainId === selectedDomainId);
    if (!exists) {
      const next = websites[0].domainId;
      setSelectedDomainId(next);
      localStorage.setItem('siteintel_selected_domain', next);
    }
  }, [websites, selectedDomainId]);

  const selectWebsite = (domainId) => {
    setSelectedDomainId(domainId);
    if (domainId) {
      localStorage.setItem('siteintel_selected_domain', domainId);
    } else {
      localStorage.removeItem('siteintel_selected_domain');
    }
  };

  const selectedWebsite = useMemo(
    () => websites.find((w) => w.domainId === selectedDomainId) || null,
    [websites, selectedDomainId]
  );

  return (
    <WebsiteContext.Provider
      value={{
        websites,
        selectedDomainId,
        selectedWebsite,
        selectWebsite,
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
