const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    // 关闭 webpack-dev-server 的红色报错遮罩
    // （全局异常已统一跳转 ErrorPage.vue，无需再叠加 dev overlay）
    client: { overlay: false },
    proxy: {
      '/api': {
        target: 'http://localhost:3000/monopoly',
        changeOrigin: true
      },
      '/ws/game': {
        target: 'http://localhost:3000',
        ws: true,
        changeOrigin: true
      },
      '/ws/gm': {
        target: 'http://localhost:3000',
        ws: true,
        changeOrigin: true
      }
    }
  }
})
