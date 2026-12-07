import axios from 'axios';

const axiosInst = axios.create({ baseURL: '/api' })

const getToken = ()=>{
    return localStorage.getItem('token');
}

axiosInst.interceptors.request.use(config => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * 统一响应拦截器
 * 后端成功格式: { isSuccess: true, data: {...} }
 * 后端失败格式: { isSuccess: false, code: '错误代码', message: '报错信息' }
 *
 * 拦截器将成功时的 data 直接解包返回，失败时抛出 { code, message } 错误
 */
axiosInst.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.isSuccess === false) {
      return Promise.reject({ code: res.code, message: res.message });
    }
    return res?.data ?? res;
  },
  (error) => {
    if (error.response?.data) {
      const backendErr = error.response.data;
      if (backendErr.isSuccess === false) {
        return Promise.reject({ code: backendErr.code, message: backendErr.message });
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInst;
