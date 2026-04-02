import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

export const extractData = async (file, documentType) => {
  const formData = new FormData();
  formData.append('documentImage', file);
  formData.append('documentType', documentType);

  const { data } = await axios.post(`${API_BASE_URL}/extract`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

  return data.extractedData;
};

export const saveForm = async (payload) => {
  const { data } = await axios.post(`${API_BASE_URL}/forms`, payload);
  return data;
};

export const getForms = async ({ search = '', name = '', documentType = '', page = 1, limit = 5 } = {}) => {
  const { data } = await axios.get(`${API_BASE_URL}/forms`, {
    params: { search, name, documentType, page, limit }
  });
  return data;
};

export const deleteForm = async (id) => {
  const { data } = await axios.delete(`${API_BASE_URL}/forms/${id}`);
  return data;
};
