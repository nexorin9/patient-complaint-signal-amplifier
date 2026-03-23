/**
 * Web API 服务
 * 提供 HTTP API 接口用于投诉分析
 */

import express from 'express';
import cors from 'cors';
import analyzer from '../lib/analyzer.js';
import transformer from '../lib/transformer.js';
import reporter from '../lib/reporter.js';

const app = express();
const PORT = process.env.PORT || 3000;

// 配置中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 全局配置
let globalConfig = {
  apiKey: process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY,
  model: process.env.LLM_MODEL || 'claude-3-5-sonnet-20241022',
  temperature: parseFloat(process.env.LLM_TEMPERATURE) || 0.3,
  maxTokens: parseInt(process.env.LLM_MAX_TOKENS) || 2048
};

// 初始化 LLM
function initLLM() {
  if (!globalConfig.apiKey) {
    throw new Error('API Key 未配置');
  }
  analyzer.initLLM(globalConfig.apiKey, {
    model: globalConfig.model,
    temperature: globalConfig.temperature,
    maxTokens: globalConfig.maxTokens
  });
}

// 健康检查（跳过认证中间件）
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'complaint-amplifier-api',
    timestamp: new Date().toISOString()
  });
});

// 获取服务信息（跳过认证中间件）
app.get('/info', (req, res) => {
  res.json({
    name: '患者投诉信号增强器 API',
    version: '1.0.0',
    endpoints: {
      '/health': '健康检查',
      '/analyze': '单条投诉分析',
      '/analyze-batch': '批量投诉分析',
      '/stats': '统计信息'
    },
    config: {
      model: globalConfig.model,
      temperature: globalConfig.temperature
    }
  });
});

// API Key 认证中间件（不应用于健康检查和信息端点）
function authMiddleware(req, res, next) {
  // 跳过 /health 和 /info 端点的认证
  if (req.path === '/health' || req.path === '/info') {
    return next();
  }

  const apiKey = req.headers['x-api-key'] || req.query.apiKey;

  // 如果没有配置 API Key，则跳过认证（开发模式）
  if (!globalConfig.apiKey) {
    return next();
  }

  // 验证 API Key
  if (apiKey && apiKey === globalConfig.apiKey) {
    return next();
  }

  res.status(401).json({
    error: '未授权',
    message: '请提供有效的 API Key'
  });
}

// 单条投诉分析
app.post('/analyze', authMiddleware, async (req, res) => {
  try {
    const { content, options = {} } = req.body;

    // 验证输入
    if (!content || typeof content !== 'string') {
      return res.status(400).json({
        error: '无效的输入',
        message: '必须提供 content 字段（字符串）'
      });
    }

    if (content.trim() === '') {
      return res.status(400).json({
        error: '无效的输入',
        message: '投诉内容不能为空'
      });
    }

    // 初始化 LLM（如果尚未初始化）
    if (!analyzer || typeof analyzer.initLLM !== 'function') {
      initLLM();
    }

    // 分析投诉
    const analysis = await analyzer.analyzeComplaint(content, {
      temperature: options.temperature || globalConfig.temperature,
      maxTokens: options.maxTokens || globalConfig.maxTokens
    });

    // 转换结果
    const transformed = transformer.extractAll(analysis);

    res.json({
      success: true,
      data: transformed,
      metadata: {
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('分析失败:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: '分析失败，请检查 API Key 和输入内容'
    });
  }
});

// 批量投诉分析
app.post('/analyze-batch', authMiddleware, async (req, res) => {
  try {
    const { complaints, options = {} } = req.body;

    // 验证输入
    if (!Array.isArray(complaints) || complaints.length === 0) {
      return res.status(400).json({
        error: '无效的输入',
        message: '必须提供 complaints 数组（至少 1 条）'
      });
    }

    // 初始化 LLM（如果尚未初始化）
    if (!analyzer || typeof analyzer.initLLM !== 'function') {
      initLLM();
    }

    // 分析投诉
    const analyses = await analyzer.analyzeBatch(complaints.map(c => c.content || c), {
      concurrency: options.concurrency || 5,
      temperature: options.temperature || globalConfig.temperature,
      maxTokens: options.maxTokens || globalConfig.maxTokens
    });

    // 转换结果
    const transformed = analyses.map(analysis => transformer.extractAll(analysis));

    // 计算统计
    const statistics = transformer.calculateStatistics(analyses);

    res.json({
      success: true,
      data: transformed,
      statistics: statistics,
      metadata: {
        timestamp: new Date().toISOString(),
        total: transformed.length
      }
    });
  } catch (error) {
    console.error('批量分析失败:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: '批量分析失败，请检查 API Key 和输入内容'
    });
  }
});

// 统计信息
app.get('/stats', authMiddleware, async (req, res) => {
  try {
    const stats = {
      totalComplaints: 0,
      avgScore: 0,
      typeDistribution: {
        态度问题: 0,
        等待问题: 0,
        效果问题: 0,
        收费问题: 0,
        环境问题: 0,
        流程问题: 0
      }
    };

    res.json({
      success: true,
      data: stats,
      metadata: {
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({
    success: false,
    error: err.message,
    message: '服务器内部错误'
  });
});

// 启动服务
function startServer(port = PORT) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      console.log(`服务器启动成功: http://localhost:${port}`);
      console.log('API 端点:');
      console.log('  POST /analyze      - 单条投诉分析');
      console.log('  POST /analyze-batch - 批量投诉分析');
      console.log('  GET  /health       - 健康检查');
      console.log('  GET  /info         - 服务信息');
      console.log('  GET  /stats        - 统计信息');

      resolve(server);
    });

    server.on('error', (error) => {
      console.error('服务器启动失败:', error.message);
      reject(error);
    });
  });
}

// 导出
export default {
  app,
  startServer,
  initLLM,
  globalConfig,
  PORT
};
