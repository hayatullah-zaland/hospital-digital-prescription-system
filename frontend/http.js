import axios from 'axios';

// په development کې Vite د /api غوښتنې port 5000 ته لېږي.
const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

export default api;
