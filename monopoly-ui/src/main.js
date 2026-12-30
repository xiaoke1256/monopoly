import { createApp } from 'vue'
import ViewUIPlus from 'view-ui-plus'
import 'view-ui-plus/dist/styles/viewuiplus.css'
import App from './App.vue'
import router from './router'
import { uploadLog } from './api/systemApi'
import './assets/styles/global.scss'

const app = createApp(App)

/**
 * 全局异常跳转函数
 *
 * 两个错误码严格区分：
 *   - httpStatus: HTTP 协议层状态码 (404/500/...)，决定页面左上角大数字 + 预设文案
 *   - bizCode:    后端业务错误码 (后端 response.js 中 fail 的 code 字段)，用于开发排查
 *
 * @param {Object} options
 * @param {number}  [options.httpStatus] - HTTP 状态码 (401/403/404/500/...)
 * @param {string|number} [options.bizCode] - 后端业务错误码 (可选)
 * @param {string}  [options.title]       - 错误标题 (可选，覆盖预设)
 * @param {string}  [options.message]     - 错误描述 (可选，覆盖预设)
 * @param {string}  [options.detail]     - 错误堆栈/详情 (仅开发环境显示)
 */
export function redirectToError(options = {}) {
  const { httpStatus = '', bizCode = '', title = '', message = '', detail = '' } = options;
  const query = {};
  if (httpStatus) query.httpStatus = httpStatus;
  if (bizCode) query.bizCode = encodeURIComponent(String(bizCode));
  if (title) query.title = encodeURIComponent(title);
  if (message) query.message = encodeURIComponent(message);
  if (detail && process.env.NODE_ENV !== 'production') {
    query.detail = encodeURIComponent(String(detail).slice(0, 500));
  }

  // 使用 replace 避免错误页面留在历史记录中
  router.replace({ path: '/error', query }).catch(() => {
    // 如果路由跳转失败，直接修改 location
    const params = new URLSearchParams(query).toString();
    window.location.replace('/error' + (params ? '?' + params : ''));
  });
}

export function redirectForHttpError({error, httpStatus, logLevel='error'}) {
  const messages = {
    500: '服务器内部错误，请稍后重试',
    502: '网关错误，后端服务可能未启动',
    503: '服务暂时不可用',
    504: '网关超时',
    401: '登录已过期，请重新登录',
    403: '抱歉，您没有权限访问此资源',
    404: '请求的资源或接口不存在',
  };
  uploadLog({ error, level: logLevel });
  redirectToError({
    httpStatus: httpStatus || 500,
    title: httpStatus ? `服务器错误 (${httpStatus})` : '网络错误',
    message: messages[httpStatus] || error.message || '请求失败',
    detail: error.config
      ? `${error.config.method?.toUpperCase()} ${error.config.url}`
      : '',
  });
}

/**
 * 判断错误是否已经被处理过，避免重复跳转
 */
let isRedirecting = false;
function safeRedirect(options) {
  if (isRedirecting) return;
  isRedirecting = true;
  redirectToError(options);
  // 重置标志，防止后续错误阻塞
  setTimeout(() => { isRedirecting = false; }, 3000);
}

// ========== 全局错误处理器 ==========

// 1. Vue 组件内错误处理
app.config.errorHandler = (err, instance, info) => {
  // 已被 axios 拦截器处理过的 HTTP 错误（5xx/4xx 已跳转错误页），
  // 不应该再被 Vue errorHandler 当成"组件渲染异常"重复跳转
  if (err && err.__handledByInterceptor) {
    return;
  }

  console.error('[Vue ErrorHandler]', err, info);
  uploadLog({ error: err, level: 'error' }).catch(console.error);

  // 业务错误对象（axios 拦截器 reject 的 { bizCode/code, message, httpStatus }）
  // 这类错误没有 .stack，本质是业务异常被调用方漏 catch 后经 Vue 转发上来，
  // 不应误判为"组件渲染异常"，否则详情会显示成 [object Object]。
  if (err && (err.bizCode || err.code) && err.message && !err.stack) {
    const bizCode = err.bizCode ?? err.code;
    const httpStatus = err.httpStatus ?? '';
    console.warn('[Vue ErrorHandler] 业务错误未被捕获，bizCode=', bizCode, 'message=', err.message);
    safeRedirect({
      httpStatus,
      bizCode,
      title: '业务异常',
      message: err.message,
      detail: JSON.stringify(err),
    });
    return;
  }

  safeRedirect({
    httpStatus: '',
    bizCode: '',
    title: '组件渲染异常',
    message: err?.message || 'Vue 组件发生了未知错误',
    detail: err?.stack || String(err),
  });
};

// 2. 全局 JS 错误捕获
window.onerror = (message, source, lineno, colno, error) => {
  console.error('[window.onerror]', { message, source, lineno, colno, error });
  uploadLog({ error: error || new Error(message), level: 'error' }).catch(console.error);
  // 忽略跨域脚本错误（没有详细信息的错误）
  if (message === 'Script error.' && !error) {
    return true;
  }
  safeRedirect({
    httpStatus: '',
    bizCode: '',
    title: '脚本执行异常',
    message: typeof message === 'string' ? message : 'JavaScript 运行时错误',
    detail: error?.stack || String(message),
  });
  return true; // 阻止默认处理
};

// 3. 未处理的 Promise 拒绝
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason || {};

  // 已被 axios 拦截器处理过的 HTTP 错误（5xx/4xx 已跳转错误页），
  // 不应被 unhandledrejection 当成"异步操作异常"重复跳转
  if (reason && reason.__handledByInterceptor) {
    event.preventDefault();
    return;
  }

  console.error('[unhandledrejection]', event.reason);

  // 如果是 axios 业务错误（有 bizCode），已由 axios 拦截器处理或交由调用方处理
  if ((reason.bizCode || reason.code) && reason.message && !reason.stack) {
    const bizCode = reason.bizCode ?? reason.code;
    const httpStatus = reason.httpStatus ?? '';
    console.warn('[unhandledrejection] 业务错误未被捕获，bizCode=', bizCode, 'message=',"httpStatus=", httpStatus, reason.message);
    // 业务错误码有值但未被处理，说明调用方没有 try/catch，兜底跳转
    safeRedirect({
      httpStatus,
      bizCode,
      title: '业务异常',
      message: reason.message || '操作失败',
      detail: JSON.stringify(reason),
    });
    event.preventDefault();
    return;
  }

  // 其他未处理的 Promise 拒绝
  safeRedirect({
    httpStatus: '',
    bizCode: '',
    title: '异步操作异常',
    message: reason?.message || 'Promise 被意外拒绝',
    detail: reason?.stack || JSON.stringify(reason),
  });
  event.preventDefault();
});

// 4. 路由错误
router.onError((error) => {
  console.error('[Router Error]', error);
  uploadLog({ error, level: 'error' }).catch(console.error);
  safeRedirect({
    httpStatus: '',
    bizCode: '',
    title: '路由跳转异常',
    message: error?.message || '路由导航过程中发生错误',
    detail: error?.stack || String(error),
  });
});

app.use(router)
app.use(ViewUIPlus)
app.mount('#app')
