export const useAnalyticsPermission = () => ({
  canView: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  can: () => true,
});

export const isAnalyticsPermissionError = (error) =>
  error?.response?.status === 403 || error?.statusCode === 403;

export default useAnalyticsPermission;
