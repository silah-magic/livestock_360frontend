import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Offline queue management
let offlineQueue: any[] = [];

// Load any existing queue from localStorage on startup
const storedQueue = localStorage.getItem('offlineQueue');
if (storedQueue) {
  offlineQueue = JSON.parse(storedQueue);
}

// Function to save queue to localStorage
const saveQueue = () => {
  localStorage.setItem('offlineQueue', JSON.stringify(offlineQueue));
};

// Add an interceptor to handle offline errors
api.interceptors.response.use(
  response => response,
  async error => {
    if (!error.response && !navigator.onLine) {
      // Store the failed request
      offlineQueue.push({
        url: error.config.url,
        method: error.config.method,
        data: error.config.data,
        headers: error.config.headers,
      });
      saveQueue();
      // Optionally, you can show a toast/alert
      console.warn('Request queued for offline sync');
      return Promise.reject({ offline: true, message: 'You are offline. Action queued.' });
    }
    return Promise.reject(error);
  }
);

// Function to sync queued actions when online
export const syncOfflineQueue = async () => {
  if (offlineQueue.length === 0) return;
  const queue = [...offlineQueue];
  offlineQueue = [];
  saveQueue();

  for (const req of queue) {
    try {
      await axios({
        method: req.method,
        url: api.defaults.baseURL + req.url,
        data: req.data,
        headers: req.headers,
      });
    } catch (err) {
      // If still fails, push back to queue
      offlineQueue.push(req);
      saveQueue();
    }
  }
};

// Listen for online events to sync
window.addEventListener('online', () => {
  syncOfflineQueue();
});

export default api;
export {}