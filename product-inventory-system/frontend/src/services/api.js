import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});


api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);


export const productAPI = {
  
  getAll: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.search) params.append('search', filters.search);
    
    return api.get(`/products?${params.toString()}`);
  },

  
  search: (name) => api.get(`/products/search?name=${encodeURIComponent(name)}`),

  
  getById: (id) => api.get(`/products/${id}`),

  
  update: (id, data) => api.put(`/products/${id}`, data),

  
  delete: (id) => api.delete(`/products/${id}`),

  
  import: (formData) => api.post('/products/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  
  export: () => api.get('/products/export', { responseType: 'blob' }),

  
  getHistory: async (id) => {
    const response = await api.get(`/products/${id}/history`);
    
    if (response.data && response.data.history) {
      return { ...response, data: response.data.history };
    }
    return response;
  }
};

export default api;