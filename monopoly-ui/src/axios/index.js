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
  // 禁用浏览器缓存，避免发 If-Modified-Since / If-None-Match 触发 304
  config.headers['Cache-Control'] = 'no-cache';
  config.headers['Pragma'] = 'no-cache';
  return config
})

/**
 * 判断该请求是否被显式声明为"可忽略错误"——即调用方不希望其失败
 * 触发全局错误页跳转（例如 POST /system/log 日志上报，上报失败不应打断用户）
 */
const isIgnorableRequest = (config = {}) => {
  return config.ignoreGlobalError === true;
};

/**
 * 判断是否为需要跳转错误页的严重 HTTP 错误
 * 区分：5xx/网络异常 → 跳转统一异常页；4xx 业务层/调用方处理
 */
const isCriticalHttpError = (error) => {
  // 调用方声明可忽略的请求，即使 5xx/网络异常也不跳转错误页
  if (isIgnorableRequest(error.config)) return false;
  const status = error.response?.status;
  // 5xx 服务器错误 → 跳转错误页
  if (status >= 500 && status < 600) return true;
  // 网络错误（无 response，如断网、DNS 解析失败）→ 跳转错误页
  if (!error.response && error.code !== 'ECONNABORTED') return true;
  return false;
};

/**
 * 统一响应拦截器
 *
 * 后端约定 (response.js):
 *   成功: HTTP 200, body={ isSuccess: true, data: {...} }
 *   失败: HTTP 通常也是 200 (业务失败), body={ isSuccess: false, code: '业务错误码', message: '报错信息' }
 *         或者显式返回 4xx/5xx (HTTP 协议层错误)
 *
 * 拦截器职责分层：
 *   - 成功: 直接解包返回 data
 *   - 业务失败 (HTTP 200 + isSuccess=false): reject({ bizCode, message }) 交给调用方处理
 *   - 401: 清 token 跳登录
 *   - 403/404 (HTTP 协议层): 跳转错误页 (传 httpStatus)
 *   - 5xx / 网络错误 (HTTP 协议层): 跳转错误页 (传 httpStatus)
 */
axiosInst.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res && res.isSuccess === false) {
      // 业务层失败：code 是后端定义的业务错误码，不是 HTTP 状态码
      return Promise.reject({ bizCode: res.code, message: res.message });
    }
    return res?.data ?? res;
  },
  (error) => {
    const status = error.response?.status;

    // --- 5xx / 网络异常: HTTP 协议层严重错误 → 跳转统一异常页 ---
    if (isCriticalHttpError(error)) {
      console.error('[Axios Critical HTTP Error]', error);
      // 标记已处理，避免 Promise reject 冒泡到 Vue errorHandler / unhandledrejection
      // 被误判为"组件渲染异常"或"异步操作异常"
      error.__handledByInterceptor = true;
      import('../main').then(({ redirectForHttpError }) => {
        redirectForHttpError({ error, httpStatus: status, logLevel: 'fatal' });
      });
      return Promise.reject(error);
    }

    // --- 401: 未授权 → 清 token 跳登录 ---
    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('sessionId');
      localStorage.removeItem('userInfo');
      const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?redirect=${currentPath}`;
      return Promise.reject({httpStatus:status, message: '登录已过期，请重新登录' });
    }

    // --- 403: HTTP 禁止访问 → 跳转错误页 (传 httpStatus) ---
    if (status === 403) {
      if (isIgnorableRequest(error.config)) {
        return Promise.reject({ httpStatus:status, message: '访问被禁止' });
      }
      import('../main').then(({ redirectForHttpError }) => {
        redirectForHttpError({ error, httpStatus: status, logLevel: 'error' });
      });
      return Promise.reject({ httpStatus:status, message: '访问被禁止' });
    }

    // --- 404: HTTP 资源不存在 → 跳转错误页 (传 httpStatus) ---
    if (status === 404) {
      if (isIgnorableRequest(error.config)) {
        return Promise.reject({ httpStatus:status, message: '资源不存在' });
      }
      import('../main').then(({ redirectForHttpError }) => {
        redirectForHttpError({ error, httpStatus: status, logLevel: 'error' });
      });
      return Promise.reject({ httpStatus:status, message: '资源不存在' });
    }

    // --- 后端 4xx + 业务 body (如 fail(res, 'USER_NOT_FOUND', '用户不存在', 400)) ---
    if (error.response?.data) {
      const backendErr = error.response.data;
      if (backendErr.isSuccess === false) {
        // 业务错误码 (后端 response.js 的 code 字段)，交由调用方处理
        return Promise.reject({ httpStatus:status, bizCode: backendErr.code, message: backendErr.message });
      }
    }

    // --- 其他 (超时等): 交给调用方处理 ---
    return Promise.reject(error);
  }
);

export default axiosInst;
