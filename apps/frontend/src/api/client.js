import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const fetchComponents = (params = {}) =>
  apiClient.get('/components', { params }).then((res) => res.data);

export const evaluateBuild = (componentIds) =>
  apiClient.post('/evaluate', { componentIds }).then((res) => res.data);

export const optimizeBudget = (budgetKZT, purpose) =>
  apiClient.post('/optimize', { budgetKZT, purpose }).then((res) => res.data);

export const fetchSavedBuilds = () =>
  apiClient.get('/builds').then((res) => res.data);

export const saveBuild = (name, componentIds) =>
  apiClient.post('/builds', { name, componentIds }).then((res) => res.data);

export const loadSavedBuild = (id) =>
  apiClient.get(`/builds/${id}`).then((res) => res.data);

export const deleteSavedBuild = (id) =>
  apiClient.delete(`/builds/${id}`).then((res) => res.data);