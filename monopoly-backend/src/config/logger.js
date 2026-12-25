import log4js from 'log4js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 日志输出根目录：monopoly-backend/logs
// __dirname = src/config，回退两级到项目根目录
const LOG_DIR = path.join(__dirname, '..', '..', 'logs');

log4js.configure({
  appenders: {
    // 控制台输出
    console: {
      type: 'console',
      layout: {
        type: 'pattern',
        pattern: '%d{yyyy-MM-dd HH:mm:ss.SSS} %[%p%] [%c] - %m',
      },
    },
    // 全量日志文件（按天滚动，保留 14 天）
    allFile: {
      type: 'dateFile',
      filename: path.join(LOG_DIR, 'all.log'),
      pattern: 'yyyy-MM-dd',
      alwaysIncludePattern: true,
      keepFileExt: true,
      numBackups: 14,
      layout: {
        type: 'pattern',
        pattern: '%d{yyyy-MM-dd HH:mm:ss.SSS} [%p] [%c] - %m',
      },
    },
    // 错误日志文件（按大小滚动）
    errorFile: {
      type: 'dateFile',
      filename: path.join(LOG_DIR, 'error.log'),
      pattern: 'yyyy-MM-dd',
      alwaysIncludePattern: true,
      keepFileExt: true,
      numBackups: 30,
      layout: {
        type: 'pattern',
        pattern: '%d{yyyy-MM-dd HH:mm:ss.SSS} [%p] [%c] - %m',
      },
    },
    // 仅把 ERROR 及以上级别分流到 errorFile
    errorFilter: {
      type: 'logLevelFilter',
      appender: 'errorFile',
      level: 'error',
    },
  },
  categories: {
    default: { appenders: ['console', 'allFile', 'errorFilter'], level: 'debug' },
  },
});

const logger = log4js.getLogger('app');

/**
 * 获取带名称的 logger
 * @param {string} category 模块名，如 'controller.game' / 'ws.game'
 */
export function getLogger(category) {
  return category ? log4js.getLogger(category) : logger;
}

export { logger };
export default logger;
