import { demoMode } from '../../../demoMode';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const DEFAULT_DATE_RANGE = {
  preset: '28days',
  startDate: null,
  endDate: null,
  isCompare: true,
  compareMode: 'previous_period',
  compareStartDate: null,
  compareEndDate: null,
};

const useWebAnalyticsStore = create(
  persist(
    set => ({
      domainId: null,
      dateRange: DEFAULT_DATE_RANGE,
      interval: null,
      chartMetric: 'visitors',
      eventsDrawerTab: null,

      openEventsDrawer: (tab = 'events') => set({ eventsDrawerTab: tab }),
      closeEventsDrawer: () => set({ eventsDrawerTab: null }),
      setDomainId: domainId => set({ domainId }),
      setDateRange: dateRange =>
        set({ dateRange: { ...DEFAULT_DATE_RANGE, ...dateRange }, interval: null }),
      setInterval: interval => set({ interval }),
      setChartMetric: chartMetric => set({ chartMetric }),
    }),
    {
      name: demoMode ? 'sample-analytics' : 'nde-web-analytics',
      partialize: state => ({
        domainId: state.domainId,
        dateRange: state.dateRange,
        chartMetric: state.chartMetric,
      }),
    }
  )
);

export default useWebAnalyticsStore;
