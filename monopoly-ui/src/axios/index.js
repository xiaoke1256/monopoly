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
 * 判断是否为需要跳转错误页的严重错误
 */
const isCriticalError = (error) => {
  const status = error.response?.status;
  // 5xx 服务器错误
  if (status >= 500 && status < 600) return true;
  // 网络错误（无 response）
  if (!error.response && error.code !== 'ECONNABORTED') return true;
  return false;
};

/**
 * 统一响应拦截器
 * 后端成功格式: { isSuccess: true, data: {...} }
 * 后端失败格式: { isSuccess: false, code: '错误代码', message: '报错信息' }
 *
 * 拦截器将成功时的 data 直接解包返回，失败时抛出 { code, message } 错误
 * 对于严重的服务器错误（5xx、网络错误），自动跳转到统一异常页面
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
    const status = error.response?.status;

    // --- 需要全局兜底跳转的严重错误 ---
    if (isCriticalError(error)) {
      console.error('[Axios Critical Error]', error);
      // 动态导入避免循环依赖
      import('../main').then(({ redirectToError }) => {
        const errorCode = status || 500;
        const messages = {
          500: '服务器内部错误，请稍后重试',
          502: '网关错误，后端服务可能未启动',
          503: '服务暂时不可用',
          504: '网关超时',
        };
        redirectToError({
          code: errorCode,
          title: status ? `服务器错误 (${status})` : '网络错误',
          message: messages[status] || error.message || '请求失败，请检查网络连接',
          detail: error.config ? `${error.config.method?.toUpperCase()} ${error.config.url}` : '',
        });
      });
      return Promise.reject(error);
    }

    // --- 401 未授权，跳转登录 ---
    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('sessionId');
      localStorage.removeItem('userInfo');
      // 使用 location 直接跳转避免路由守卫循环
      const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?redirect=${currentPath}`;
      return Promise.reject({ code: 401, message: '登录已过期，请重新登录' });
    }

    // --- 403 禁止访问 ---
    if (status === 403) {
      import('../main').then(({ redirectToError }) => {
        redirectToError({
          code: 403,
          title: '访问被禁止',
          message: '抱歉，您没有权限访问此资源',
        });
      });
      return Promise.reject({ code: 403, message: '访问被禁止' });
    }

    // --- 404 资源不存在 ---
    if (status === 404) {
      import('../main').then(({ redirectToError }) => {
        redirectToError({
          code: 404,
          title: '接口不存在',
          message: '请求的资源或接口不存在',
        });
      });
      return Promise.reject({ code: 404, message: '资源不存在' });
    }

    // --- 业务层错误处理（交给调用方） ---
    if (error.response?.data) {
      const backendErr = error.response.data;
      if (backendErr.isSuccess === false) {
        return Promise.reject({ code: backendErr.code, message: backendErr.message });
      }
    }

    // 其他错误（如超时等），交给调用方处理
    return Promise.reject(error);
  }
);

export default axiosInst;
