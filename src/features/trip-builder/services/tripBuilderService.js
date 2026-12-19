import { api } from '../../../config/api.js';

export const tripBuilderService = {
  estimate: async (payload) => {
    const r = await api.post('/trip-builder/estimate', payload);
    return r.data.data;
  },
  submit: async (payload) => {
    const r = await api.post('/trip-builder/request', payload);
    return r.data.data;
  },
};
