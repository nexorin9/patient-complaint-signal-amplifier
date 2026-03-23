/**
 * 日志模块
 * 统一日志记录系统
 */

import fs from 'fs';
import path from 'path';
import winston from 'winston';
import { fileURLToPath } from 'url';
import { combine, timestamp, printf, errors, colorize, simple } from 'winston/format';

// 日志目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOG_DIR = path.join(__dirname, '..', 'logs');

// 确保日志目录存在
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

// 日志格式
const logFormat = printf(({ level, message, timestamp, stack }) => {
  if (stack) {
    return `${timestamp} [${level.toUpperCase()}] ${message}\n${stack}`;
  }
  return `${timestamp} [${level.toUpperCase()}] ${message}`;
});

// 创建日志实例
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    errors({ stack: true }),
    logFormat
  ),
  transports: [
    // 控制台输出
    new winston.transports.Console({
      format: combine(colorize(), simple()),
      silent: process.env.SILENT_LOG === 'true',
    }),
    // 文件输出 - 所有级别
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'app.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 5,
      tailable: true,
    }),
    // 文件输出 - 错误级别
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'error.log'),
      level: 'error',
      maxsize: 10485760,
      maxFiles: 5,
    }),
    // 文件输出 - 调试级别
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'debug.log'),
      level: 'debug',
      maxsize: 10485760,
      maxFiles: 5,
    }),
  ],
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'exceptions.log'),
      maxsize: 10485760,
      maxFiles: 5,
    }),
  ],
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'rejections.log'),
      maxsize: 10485760,
      maxFiles: 5,
    }),
  ],
});

/**
 * 获取日志实例
 * @returns {winston.Logger} 日志实例
 */
function getLogger() {
  return logger;
}

/**
 * 设置日志级别
 * @param {string} level - 日志级别
 */
function setLogLevel(level) {
  logger.level = level;
  logger.info(`日志级别已设置为: ${level}`);
}

/**
 * 获取文件传输器
 * @param {string} filename - 文件名
 * @returns {winston.File} 文件传输器
 */
function getFileTransport(filename) {
  return new winston.transports.File({
    filename: path.join(LOG_DIR, filename),
    maxsize: 10485760,
    maxFiles: 5,
  });
}

/**
 * 添加自定义传输器
 * @param {winston.Transport} transport - 传输器实例
 */
function addTransport(transport) {
  logger.add(transport);
}

/**
 * 移除传输器
 * @param {winston.Transport} transport - 传输器实例
 */
function removeTransport(transport) {
  logger.remove(transport);
}

/**
 * 清除所有文件日志
 */
function clearFileLogs() {
  try {
    const files = fs.readdirSync(LOG_DIR);
    files.forEach(file => {
      if (file.endsWith('.log')) {
        fs.unlinkSync(path.join(LOG_DIR, file));
      }
    });
  } catch (error) {
    console.error('清除日志文件失败:', error.message);
  }
}

/**
 * 格式化错误日志
 * @param {Error} error - 错误对象
 * @returns {Object} 格式化的错误信息
 */
function formatError(error) {
  return {
    name: error.name || 'Error',
    message: error.message || 'Unknown error',
    stack: error.stack || 'No stack trace',
    timestamp: new Date().toISOString(),
  };
}

/**
 * 跟踪请求日志
 * @param {Object} options - 选项
 * @param {string} options.method - HTTP 方法
 * @param {string} options.path - 请求路径
 * @param {Object} options.body - 请求体
 * @param {number} options.duration - 耗时(ms)
 * @param {number} options.statusCode - 状态码
 */
function logRequest(options) {
  const { method, path, body, duration, statusCode } = options;

  logger.info({
    type: 'request',
    method,
    path,
    duration: `${duration}ms`,
    statusCode,
    bodySize: body ? JSON.stringify(body).length : 0,
  });
}

/**
 * 日志中间件（用于 Express）
 * @returns {Function} Express 中间件函数
 */
function loggerMiddleware() {
  return (req, res, next) => {
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;

      logger.info({
        type: 'http',
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent') || '',
      });
    });

    next();
  };
}

/**
 * 初始化日志系统
 * @param {Object} options - 选项
 */
function init(options = {}) {
  const { level, silent } = options;

  if (level) {
    setLogLevel(level);
  }

  if (silent) {
    logger.transports.console.silent = true;
  }

  logger.info('日志系统初始化完成');
  logger.info(`日志级别: ${logger.level}`);
  logger.info(`日志目录: ${LOG_DIR}`);
}

// 导出
export default {
  logger,
  getLogger,
  setLogLevel,
  getFileTransport,
  addTransport,
  removeTransport,
  clearFileLogs,
  formatError,
  logRequest,
  loggerMiddleware,
  init,
  LOG_DIR,
};

// 全局异常处理
process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的 Promise 拒绝:', formatError(reason));
});

process.on('uncaughtException', error => {
  logger.error('未捕获的异常:', formatError(error));
  process.exit(1);
});
