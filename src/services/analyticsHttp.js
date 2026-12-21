import axios from 'axios';
import { toast } from 'sonner';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/v1').replace(/\/$/, '');

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const handleError = (error, showErrorToast = true) => {
  if (axios.isCancel(error)) return Promise.reject(error);
  const message =
    error?.response?.data?.message || error?.message || 'An unexpected error occurred';
  if (showErrorToast) toast.error(message);
  return Promise.reject(error);
};

export const createAnalyticsClient = (prefix = '') => {
  const pathOf = (url) => `${prefix}${url}`;

  return {
    get: async (url, params, signal, options = {}) => {
      try {
        const res = await axiosInstance.get(pathOf(url), { params, signal });
        return res.data;
      } catch (error) {
        return handleError(error, options.showErrorToast !== false);
      }
    },
    post: async (url, body, options = {}) => {
      try {
        const res = await axiosInstance.post(pathOf(url), body);
        return res.data;
      } catch (error) {
        return handleError(error, options.showErrorToast !== false);
      }
    },
    put: async (url, body, options = {}) => {
      try {
        const res = await axiosInstance.put(pathOf(url), body);
        return res.data;
      } catch (error) {
        return handleError(error, options.showErrorToast !== false);
      }
    },
    patch: async (url, body, options = {}) => {
      try {
        const res = await axiosInstance.patch(pathOf(url), body);
        return res.data;
      } catch (error) {
        return handleError(error, options.showErrorToast !== false);
      }
    },
    delete: async (url, options = {}) => {
      try {
        const res = await axiosInstance.delete(pathOf(url));
        return res.data;
      } catch (error) {
        return handleError(error, options.showErrorToast !== false);
      }
    },
    download: async (url, params) => {
      try {
        const res = await axiosInstance.get(pathOf(url), {
          params,
          responseType: 'blob',
        });
        const disposition = res.headers['content-disposition'] || '';
        const match = disposition.match(/filename="?([^"]+)"?/i);
        const filename = match?.[1] || 'analytics-export.csv';
        const blobUrl = URL.createObjectURL(res.data);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(blobUrl);
        return true;
      } catch (error) {
        return handleError(error, true);
      }
    },
  };
};
