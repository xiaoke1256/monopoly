<template>
  <div class="error-page">
    <div class="error-modal">
      <div class="error-modal-header">
        <span class="error-modal-title">
          <span class="title-icon">⚠️</span>
          {{ headerText }}
        </span>
      </div>
      <div class="error-modal-body">
        <!-- 大数字（HTTP 状态码）或 emoji 图标 -->
        <div class="code-zone" v-if="effectiveHttpStatus">
          <span class="code-box">{{ displayHttpStatus }}</span>
        </div>
        <div class="code-zone icon-only" v-else>
          <span class="icon-emoji">😵</span>
        </div>

        <!-- 业务码（灰色小字标签） -->
        <div v-if="effectiveBizCode" class="biz-code-tag">
          <span class="tag-label">业务码</span>
          <span class="tag-value">{{ effectiveBizCode }}</span>
        </div>

        <h2 class="error-title">{{ displayTitle }}</h2>
        <p class="error-message">{{ displayMessage }}</p>

        <!-- 详情（开发环境才显示）；移动端默认折叠，可点击展开 -->
        <div v-if="showDetail && errorDetail" class="error-detail" :class="{ collapsed: isMobile && !detailExpanded }">
          <div class="detail-label detail-label-toggle" @click="toggleDetail">
            错误详情
            <span v-if="isMobile" class="toggle-arrow">{{ detailExpanded ? '收起 ▲' : '展开 ▼' }}</span>
          </div>
          <pre v-show="!isMobile || detailExpanded">{{ errorDetail }}</pre>
        </div>
      </div>
      <div class="error-modal-footer">
        <button @click="handleBack" class="ivu-btn ivu-btn-default">返回上一页</button>
        <button @click="handleHome" class="ivu-btn ivu-btn-primary">回到首页</button>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * ErrorPage 接收的 query 参数 (严格区分两类错误码)：
 *   httpStatus: HTTP 协议层状态码 (401/403/404/500/502/...)
 *   bizCode:    后端业务错误码 (后端 response.js 中 fail 的 code 字段)
 *   title:      自定义标题
 *   message:    自定义描述
 *   detail:     错误详情/堆栈 (仅开发环境)
 */
export default {
  name: 'ErrorPage',
  props: {
    httpStatus: { type: [Number, String], default: '' },
    bizCode: { type: [Number, String], default: '' },
    title: { type: String, default: '' },
    message: { type: String, default: '' },
  },
  data() {
    return {
      queryHttpStatus: '',
      queryBizCode: '',
      queryTitle: '',
      queryMessage: '',
      errorDetail: '',
      showDetail: false,
      isMobile: false,
      detailExpanded: false,
    };
  },
  computed: {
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
    displayHttpStatus() {
      if (typeof this.effectiveHttpStatus === 'number') return this.effectiveHttpStatus;
      const n = parseInt(this.effectiveHttpStatus, 10);
      return Number.isNaN(n) ? '' : n;
    },
    headerText() {
      const titles = {
        404: '页面未找到',
        403: '访问被禁止',
        401: '未授权访问',
        500: '服务器异常',
        502: '网关错误',
        503: '服务不可用',
        504: '网关超时',
      };
      return this.effectiveTitle
        || (this.displayHttpStatus && titles[this.displayHttpStatus])
        || '系统异常';
    },
    displayTitle() {
      return '';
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
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile);
  },
  unmounted() {
    window.removeEventListener('resize', this.checkMobile);
  },
  methods: {
    checkMobile() {
      this.isMobile = window.innerHeight <= 414;
    },
    toggleDetail() {
      this.detailExpanded = !this.detailExpanded;
    },
    parseRouteQuery() {
      const query = this.$route.query || {};

      if (query.httpStatus) {
        const n = parseInt(query.httpStatus, 10);
        this.queryHttpStatus = Number.isNaN(n) ? query.httpStatus : n;
      }

      if (query.bizCode) {
        try { this.queryBizCode = decodeURIComponent(query.bizCode); }
        catch { this.queryBizCode = query.bizCode; }
      }

      if (query.title) {
        try { this.queryTitle = decodeURIComponent(query.title); }
        catch { this.queryTitle = query.title; }
      }
      if (query.message) {
        try { this.queryMessage = decodeURIComponent(query.message); }
        catch { this.queryMessage = query.message; }
      }
      if (query.detail) {
        try { this.errorDetail = decodeURIComponent(query.detail); }
        catch { this.errorDetail = query.detail; }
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
