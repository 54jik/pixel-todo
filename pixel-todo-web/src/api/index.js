import axios from 'axios';

const API_BASE_URL = '/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const saved = localStorage.getItem('pixelTodoUser');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.token) {
          config.headers['Authorization'] = `Bearer ${data.token}`;
        }
      } catch (e) {
        // ignore parse errors
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

axiosInstance.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  },
);

export const menuApi = {
  list() {
    return axiosInstance.post('/menu/list');
  },
};

export const categoryApi = {
  list() {
    return axiosInstance.post('/category/list');
  },
  create(data) {
    return axiosInstance.post('/category/create', data);
  },
  update(id, data) {
    return axiosInstance.post(`/category/update/${id}`, data);
  },
  delete(id) {
    return axiosInstance.post(`/category/delete/${id}`);
  },
};

export const tagApi = {
  list() {
    return axiosInstance.post('/tag/list');
  },
  create(data) {
    return axiosInstance.post('/tag/create', data);
  },
  delete(id) {
    return axiosInstance.post(`/tag/delete/${id}`);
  },
};

export const userApi = {
  login(data) {
    return axiosInstance.post('/user/login', data);
  },
  register(data) {
    return axiosInstance.post('/user/register', data);
  },
  getUser(id) {
    return axiosInstance.post(`/user/detail/${id}`);
  },
};

export const todoApi = {
  create(data) {
    return axiosInstance.post('/todo/create', data);
  },
  list(params = {}) {
    return axiosInstance.post('/todo/list', null, { params });
  },
  listByStatus(status, params = {}) {
    return axiosInstance.post(`/todo/list/status/${status}`, null, { params });
  },
  getById(id) {
    return axiosInstance.post(`/todo/detail/${id}`);
  },
  update(id, data) {
    return axiosInstance.post(`/todo/update/${id}`, data);
  },
  toggleComplete(id) {
    return axiosInstance.post(`/todo/toggle/${id}`);
  },
  delete(id) {
    return axiosInstance.post(`/todo/delete/${id}`);
  },
  upcoming() {
    return axiosInstance.post('/todo/upcoming');
  },
  calendar(startDate, endDate) {
    return axiosInstance.post('/todo/calendar', null, {
      params: { startDate, endDate }
    });
  },
};

export const subtaskApi = {
  list(todoId) {
    return axiosInstance.post(`/subtask/list/${todoId}`);
  },
  create(data) {
    return axiosInstance.post('/subtask/create', data);
  },
  update(id, data) {
    return axiosInstance.post(`/subtask/update/${id}`, data);
  },
  toggle(id) {
    return axiosInstance.post(`/subtask/toggle/${id}`);
  },
  delete(id) {
    return axiosInstance.post(`/subtask/delete/${id}`);
  },
};

// 天气 API（open-meteo 免费无需 key，位置写死南京江宁）
const HOME = { lat: 31.95, lon: 118.84, city: '南京江宁' };

export const weatherApi = {
  async current() {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${HOME.lat}&longitude=${HOME.lon}&current_weather=true`;
      const res = await axios.get(url, { timeout: 5000 });
      const cw = (res.data && res.data.current_weather) || null;
      if (!cw) return null;

      const wmoDesc = {
        0: '晴', 1: '晴', 2: '多云', 3: '阴',
        45: '雾', 48: '雾凇',
        51: '小雨', 53: '小雨', 55: '中雨',
        61: '小雨', 63: '中雨', 65: '大雨',
        71: '小雪', 73: '中雪', 75: '大雪',
        80: '阵雨', 81: '阵雨', 82: '暴雨',
        85: '阵雪', 86: '阵雪',
        95: '雷暴', 96: '雷暴', 99: '雷暴',
      };

      return {
        temp: Math.round(cw.temperature),
        desc: wmoDesc[cw.weathercode] || '',
        code: cw.weathercode != null ? cw.weathercode : 0,
        city: HOME.city,
      };
    } catch (e) {
      return null;
    }
  },
};
