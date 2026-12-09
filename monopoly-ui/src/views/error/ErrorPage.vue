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
      code: 500,
      title: '',
      message: '',
      errorDetail: '',
      showDetail: false,
    };
  },
  computed: {
    displayCode() {
      return this.code || 500;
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
      if (query.code) {
        this.code = parseInt(query.code, 10) || 500;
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
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.error-container {
  background: #fff;
  border-radius: 16px;
  padding: 48px 40px;
  text-align: center;
  max-width: 520px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.error-code {
  font-size: 96px;
  font-weight: 700;
  color: #667eea;
  line-height: 1;
  margin-bottom: 16px;
  letter-spacing: -4px;
}

.error-title {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
}

.error-message {
  font-size: 15px;
  color: #666;
  line-height: 1.6;
  margin-bottom: 24px;
}

.error-detail {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 24px;
  text-align: left;

  .detail-label {
    font-size: 13px;
    color: #999;
    margin-bottom: 8px;
  }

  pre {
    font-size: 12px;
    color: #e74c3c;
    white-space: pre-wrap;
    word-break: break-all;
    margin: 0;
    max-height: 200px;
    overflow-y: auto;
    font-family: 'Consolas', 'Monaco', monospace;
  }
}

.error-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.btn {
  padding: 10px 28px;
  font-size: 15px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background: #667eea;
  color: #fff;

  &:hover {
    background: #5a6fd6;
    transform: translateY(-1px);
  }
}

.btn-secondary {
  background: #f0f0f0;
  color: #666;

  &:hover {
    background: #e4e4e4;
  }
}
</style>
