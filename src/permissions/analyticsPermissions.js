import { demoMode } from '../demoMode';
export const useAnalyticsPermission = () => ({
  canView: true,
  canCreate: !demoMode,
  canUpdate: !demoMode,
  canDelete: !demoMode,
  can: () => !demoMode,
});

export const isAnalyticsPermissionError = (error) =>
  error?.response?.status === 403 || error?.statusCode === 403;

export default useAnalyticsPermission;
