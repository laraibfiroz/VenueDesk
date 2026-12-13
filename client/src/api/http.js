import axios from 'axios';

export const http = axios.create({ baseURL: '/api', timeout: 15000 });

http.interceptors.request.use((request) => {
  const token = localStorage.getItem('venuedesk_token');
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const response = error.response;
    const normalized = response
      ? { status: response.status, code: response.data?.error?.code, message: response.data?.error?.message, details: response.data?.error?.details }
      : { status: 0, code: 'NETWORK_ERROR', message: 'Unable to reach the server.', details: undefined };
    if (normalized.status === 401
      && !error.config?.url?.includes('/auth/login')
      && !error.config?.url?.includes('/auth/register')) {
      localStorage.removeItem('venuedesk_token');
      window.dispatchEvent(new CustomEvent('venuedesk:unauthenticated'));
    }
    return Promise.reject(normalized);
  }
);
