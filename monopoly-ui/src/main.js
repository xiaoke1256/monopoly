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
 * @param {Object} options
 * @param {number} options.code - 错误码
 * @param {string} options.title - 错误标题
 * @param {string} options.message - 错误描述
 * @param {string} options.detail - 错误详情（仅开发环境显示）
 */
export function redirectToError(options = {}) {
  const { code='', title = '', message = '', detail = '' } = options;
  const query = { code };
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

/**
 * 判断是否为http严重错误
 */
const isCriticalError = (code) => {
  // 5xx 服务器错误
  if (code >= 500 && code < 600) return true;
  // 网络错误（无 response）
  if (code === 'ECONNABORTED') return true;
  return false;
};


// 1. Vue 组件内错误处理
app.config.errorHandler = (err, instance, info) => {
  console.error('[Vue ErrorHandler]', err, info);
  uploadLog({ error: err, level: 'error' }).catch(console.error);
  safeRedirect({
    code: '',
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
    code: '',
    title: '脚本执行异常',
    message: typeof message === 'string' ? message : 'JavaScript 运行时错误',
    detail: error?.stack || String(message),
  });
  return true; // 阻止默认处理
};

// 3. 未处理的 Promise 拒绝
window.addEventListener('unhandledrejection', (event) => {
  console.error('[unhandledrejection]', event.reason);
  const reason = event.reason || {};

  // 如果是 axios 业务错误（已有 code），交给 axios 拦截器处理
  if (reason.code && reason.message && !reason.stack && isCriticalError(reason.code)) {
    console.error('[Axios Critical Error]', reason);
    return;
  }

  console.error('[Unhandled Promise Rejection] reason?.code', reason?.code);

  safeRedirect({
    code: reason?.code||'',
    title: '异步操作异常',
    message: reason?.message || 'Promise 被意外拒绝',
    detail: reason?.stack || JSON.stringify(reason),
  });
  // 阻止控制台默认报错
  event.preventDefault();
});

// 4. 路由错误
router.onError((error) => {
  console.error('[Router Error]', error);
  uploadLog({ error, level: 'error' }).catch(console.error);
  safeRedirect({
    code: '',
    title: '路由跳转异常',
    message: error?.message || '路由导航过程中发生错误',
    detail: error?.stack || String(error),
  });
});

app.use(router)
app.use(ViewUIPlus)
app.mount('#app')
