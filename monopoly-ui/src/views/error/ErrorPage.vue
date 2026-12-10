<template>
  <div class="error-page">
    <div class="error-container">
      <div v-if="effectiveHttpStatus" class="error-code">{{ displayHttpStatus }}</div>
      <div v-if="effectiveBizCode" class="biz-code-tag">业务码: {{ effectiveBizCode }}</div>
      <div class="error-title">{{ displayTitle }}</div>
      <div class="error-message">{{ displayMessage }}</div>
      <div v-if="showDetail && errorDetail" class="error-detail">
        <div class="detail-label">错误详情：</div>
        <pre>{{ errorDetail }}</pre>
      </div>
      <div class="error-actions">
        <button @click="handleBack" class="btn btn-secondary">返回上一页</button>
        <button @click="handleHome" class="btn btn-primary">回到首页</button>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * ErrorPage 接收的 query 参数 (严格区分两类错误码)：
 *   httpStatus: HTTP 协议层状态码 (401/403/404/500/502/...) —— 决定大数字展示 + 预设文案
 *   bizCode:    后端业务错误码 (后端 response.js 中 fail 的 code 字段) —— 开发者排查用
 *   title:      自定义标题 (可选，覆盖预设)
 *   message:    自定义描述 (可选，覆盖预设)
 *   detail:     错误详情/堆栈 (仅开发环境由 main.js 传入)
 */
export default {
  name: 'ErrorPage',
  // 支持从 route props 读取 (NotFound 路由静态传入 httpStatus=404)
  props: {
    httpStatus: { type: [Number, String], default: '' },
    bizCode: { type: [Number, String], default: '' },
    title: { type: String, default: '' },
    message: { type: String, default: '' },
  },
  data() {
    return {
      // 内部状态：从 query 解析，props 作为兜底
      queryHttpStatus: '',
      queryBizCode: '',
      queryTitle: '',
      queryMessage: '',
      errorDetail: '',
      showDetail: false,
    };
  },
  computed: {
    // 最终生效值：query 解析结果优先，否则退回 props
    effectiveHttpStatus() {
      return this.queryHttpStatus !== '' ? this.queryHttpStatus : this.httpStatus;
    },
    effectiveBizCode() {
      return this.queryBizCode !== '' ? this.queryBizCode : this.bizCode;
    },
    effectiveTitle() {
      return this.queryTitle || this.title;
    },
    effectiveMessage() {
      return this.queryMessage || this.message;
    },
    // 大数字展示区：只有 httpStatus 是数字时才展示
    displayHttpStatus() {
      if (typeof this.effectiveHttpStatus === 'number') return this.effectiveHttpStatus;
      const n = parseInt(this.effectiveHttpStatus, 10);
      return Number.isNaN(n) ? '' : n;
    },
    displayTitle() {
      // 预设文案基于 HTTP 状态码匹配
      const titles = {
        404: '页面未找到',
        403: '访问被禁止',
        401: '未授权访问',
        500: '服务器异常',
        502: '网关错误',
        503: '服务不可用',
        504: '网关超时',
      };
      // 先看调用方是否传了 title，再按 httpStatus 匹配预设，最后兜底
      return this.effectiveTitle
        || (this.displayHttpStatus && titles[this.displayHttpStatus])
        || '系统异常';
    },
    displayMessage() {
      const messages = {
        404: '抱歉，您访问的页面不存在或已被移除。',
        403: '抱歉，您没有权限访问此页面。',
        401: '抱歉，您需要登录后才能访问。',
        500: '抱歉，系统发生了未知错误，请稍后重试。',
        502: '抱歉，网关服务暂时不可用。',
        503: '抱歉，服务正在维护中，请稍后再试。',
        504: '抱歉，网关请求超时。',
      };
      return this.effectiveMessage
        || (this.displayHttpStatus && messages[this.displayHttpStatus])
        || '系统开小差了，请稍后再试。';
    },
  },
  created() {
    this.parseRouteQuery();
  },
  methods: {
    parseRouteQuery() {
      const query = this.$route.query || {};

      // HTTP 协议层状态码
      if (query.httpStatus) {
        const n = parseInt(query.httpStatus, 10);
        this.queryHttpStatus = Number.isNaN(n) ? query.httpStatus : n;
      }

      // 后端业务错误码 (字符串或数字都支持)
      if (query.bizCode) {
        try {
          this.queryBizCode = decodeURIComponent(query.bizCode);
        } catch {
          this.queryBizCode = query.bizCode;
        }
      }

      if (query.title) {
        this.queryTitle = decodeURIComponent(query.title);
      }
      if (query.message) {
        this.queryMessage = decodeURIComponent(query.message);
      }
      if (query.detail) {
        try {
          this.errorDetail = decodeURIComponent(query.detail);
        } catch {
          this.errorDetail = query.detail;
        }
        this.showDetail = true;
      }
    },
    handleBack() {
      if (window.history.length > 1) {
        this.$router.go(-1);
      } else {
        this.handleHome();
      }
    },
    handleHome() {
      this.$router.push('/');
    },
  },
};
</script>

<style lang="scss" scoped>
@import "@/assets/styles/error-page.scss";
</style>
