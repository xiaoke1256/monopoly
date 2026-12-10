<template>
  <div class="error-page">
    <div class="error-container">
      <div class="error-code">{{ displayCode }}</div>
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
export default {
  name: 'ErrorPage',
  data() {
    return {
      code: '',
      title: '',
      message: '',
      errorDetail: '',
      showDetail: false,
    };
  },
  computed: {
    displayCode() {
      return this.code || '';
    },
    displayTitle() {
      const titles = {
        404: '页面未找到',
        403: '访问被禁止',
        401: '未授权访问',
        500: '服务器异常',
        502: '网关错误',
        503: '服务不可用',
      };
      return this.title || titles[this.code] || '系统异常';
    },
    displayMessage() {
      const messages = {
        404: '抱歉，您访问的页面不存在或已被移除。',
        403: '抱歉，您没有权限访问此页面。',
        401: '抱歉，您需要登录后才能访问。',
        500: '抱歉，系统发生了未知错误，请稍后重试。',
        502: '抱歉，网关服务暂时不可用。',
        503: '抱歉，服务正在维护中，请稍后再试。',
      };
      return this.message || messages[this.code] || '系统开小差了，请稍后再试。';
    },
  },
  created() {
    this.parseRouteQuery();
  },
  methods: {
    parseRouteQuery() {
      const query = this.$route.query || {};
      console.log('[ErrorPage] Route query:', query);
      if (query.code) {
        const code = parseInt(query.code, 10);
        this.code = Number.isNaN(code) ? query.code : code;
        if (typeof this.code === 'string' && this.code.trim() === '') {
          this.code = '';
        }
      }
      if (query.title) {
        this.title = decodeURIComponent(query.title);
      }
      if (query.message) {
        this.message = decodeURIComponent(query.message);
      }
      if (query.detail) {
        this.errorDetail = decodeURIComponent(query.detail);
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
