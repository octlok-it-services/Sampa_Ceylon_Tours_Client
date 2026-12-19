import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let accessToken = null;
export function setAccessToken(t) { accessToken = t; }
export function getAccessToken() { return accessToken; }

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = 'Bearer ' + accessToken;
  }
  return config;
});

let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config || {};
    const isAuthRoute = original.url && (original.url.indexOf('/auth/') !== -1 || original.url.indexOf('/account/verify') !== -1 || original.url.indexOf('/account/magic-link') !== -1 || original.url.indexOf('/account/register') !== -1);
    if (error.response && error.response.status === 401 && !original._retry && !isAuthRoute) {
      original._retry = true;
      try {
        if (!refreshing) {
          refreshing = api.post('/auth/refresh').finally(() => { refreshing = null; });
        }
        const r = await refreshing;
        const token = r.data && r.data.data && r.data.data.accessToken;
        if (token) {
          setAccessToken(token);
          original.headers.Authorization = 'Bearer ' + token;
          return api(original);
        }
      } catch (e) {
        setAccessToken(null);
      }
    }
    return Promise.reject(error);
  }
);

export function getApiError(err) {
  return (err && err.response && err.response.data && err.response.data.error && err.response.data.error.message) ||
    (err && err.message) || 'Something went wrong';
}
