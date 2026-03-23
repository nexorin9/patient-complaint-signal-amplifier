/**
 * LLM 分析引擎
 * 调用 LLM 分析投诉文本并提取意图
 */

import { Anthropic } from '@anthropic-ai/sdk';
import { OpenAI } from 'openai';
import fs from 'fs';

/**
 * 默认配置
 */
const defaultConfig = {
  model: 'claude-3-5-sonnet-20241022',
  temperature: 0.3,
  maxTokens: 2048,
  maxRetries: 3,
  retryDelay: 1000,
};

/**
 * LLM 客户端实例
 */
let client = null;
let provider = null;
let selectedModel = null;

/**
 * Prompt 模板
 */
const promptTemplate = `你是一个专业的医疗投诉分析助手。请从患者投诉文本中提取真实意图、服务触点、问题类型和可执行改进项。

请按照以下 JSON 格式输出分析结果，不要包含任何其他内容：

{
  "originalComplaint": "原始投诉内容",
  "realIntent": "患者真实意图（用简洁明了的语句描述）",
  "serviceTouchpoints": ["服务触点1", "服务触点2"],
  "problemType": {
    "primary": "主要问题类型",
    "secondary": ["次要问题类型"]
  },
  "actionableItems": [
    {
      "item": "可执行的具体改进项",
      "priority": "高/中/低",
      "reason": "优先级说明"
    }
  ],
  "metadata": {
    "sentiment": "情绪倾向（正面/负面/中性）",
    "urgency": "紧急程度（高/中/低）",
    "keywords": ["关键词1", "关键词2"]
  }
}

问题类型分类：
- 态度问题：医务人员态度不好、不耐烦、冷漠等
- 等待问题：排队时间长、等候时间久、预约难等
- 效果问题：治疗效果不佳、检查结果不满意等
- 收费问题：费用高、收费不透明、多收费等
- 环境问题：环境差、设施老旧、秩序混乱等
- 流程问题：流程复杂、手续繁琐、信息不清等

请.analyze this complaint and output JSON only: {{complaint}}`;

/**
 * 初始化 LLM 客户端
 * @param {string} apiKey - API Key
 * @param {Object} options - 选项
 * @returns {boolean} 初始化是否成功
 */
function initLLM(apiKey, options = {}) {
  const config = { ...defaultConfig, ...options };

  if (!apiKey) {
    throw new Error('API Key 不能为空');
  }

  // 优先使用 Anthropic
  if (process.env.ANTHROPIC_API_KEY || apiKey.includes('sk-ant-')) {
    provider = 'anthropic';
    client = new Anthropic({ apiKey });
    selectedModel = config.model || 'claude-3-5-sonnet-20241022';
    console.log('使用 Anthropic 客户端');
  } else {
    // 使用 OpenAI
    provider = 'openai';
    client = new OpenAI({ apiKey });
    selectedModel = config.model || 'gpt-4o-mini';
    console.log('使用 OpenAI 客户端');
  }

  return true;
}

/**
 * 获取默认的分析 Prompt
 * @returns {string} Prompt 模板
 */
function getDefaultPrompt() {
  return promptTemplate;
}

/**
 * 构建分析 Prompt
 * @param {string} complaintText - 投诉文本
 * @param {string} customPrompt - 自定义 Prompt（可选）
 * @returns {string} 完整的 Prompt
 */
function buildPrompt(complaintText, customPrompt = null) {
  if (customPrompt) {
    return customPrompt.replace('{{complaint}}', complaintText);
  }
  return promptTemplate.replace('{{complaint}}', complaintText);
}

/**
 * 分析单条投诉
 * @param {string} complaintText - 投诉文本
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 分析结果
 */
async function analyzeComplaint(complaintText, options = {}) {
  if (!client) {
    throw new Error('LLM 未初始化，请先调用 initLLM()');
  }

  if (typeof complaintText !== 'string' || complaintText.trim() === '') {
    throw new Error('投诉文本不能为空');
  }

  const config = { ...defaultConfig, ...options };
  const prompt = buildPrompt(complaintText, config.prompt);

  let lastError = null;

  // 重试机制
  for (let attempt = 1; attempt <= config.maxRetries; attempt++) {
    try {
      console.log(`分析中 (尝试 ${attempt}/${config.maxRetries})...`);

      let responseContent = '';

      if (provider === 'anthropic') {
        const result = await client.messages.create({
          model: selectedModel,
          max_tokens: config.maxTokens,
          temperature: config.temperature,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          response_format: { type: 'json_object' },
        });
        responseContent = result.content[0].text;
      } else {
        // OpenAI
        const result = await client.chat.completions.create({
          model: selectedModel,
          max_tokens: config.maxTokens,
          temperature: config.temperature,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          response_format: { type: 'json_object' },
        });
        responseContent = result.choices[0].message.content;
      }

      // 解析 JSON
      let analysisResult;
      try {
        analysisResult = JSON.parse(responseContent);
      } catch (error) {
        console.warn('解析 JSON 失败，尝试提取 JSON 片段');
        const jsonMatch = responseContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          analysisResult = JSON.parse(jsonMatch[0]);
        } else {
          const wrappedError = new Error('无法从响应中解析 JSON');
          wrappedError.cause = error;
          throw wrappedError;
        }
      }

      // 验证结果
      validateAnalysisResult(analysisResult);

      return analysisResult;
    } catch (error) {
      lastError = error;
      console.warn(`分析失败: ${error.message}`);

      if (attempt < config.maxRetries) {
        const delay = config.retryDelay * Math.pow(2, attempt - 1);
        console.log(`等待 ${delay}ms 后重试...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  const finalError = new Error(`分析失败，已重试 ${config.maxRetries} 次: ${lastError.message}`);
  finalError.cause = lastError;
  throw finalError;
}

/**
 * 批量分析投诉
 * @param {Array} complaints - 投诉数据数组
 * @param {Object} options - 选项
 * @returns {Promise<Array>} 分析结果数组
 */
async function analyzeBatch(complaints, options = {}) {
  if (!Array.isArray(complaints) || complaints.length === 0) {
    throw new Error('投诉数组不能为空');
  }

  const results = [];
  const concurrency = options.concurrency || 3; // 默认并发数

  for (let i = 0; i < complaints.length; i += concurrency) {
    const batch = complaints.slice(i, i + concurrency);

    console.log(
      `处理批次 ${Math.floor(i / concurrency) + 1}/${Math.ceil(complaints.length / concurrency)} (${batch.length} 条)`
    );

    try {
      const batchResults = await Promise.all(
        batch.map(complaint => analyzeComplaint(complaint.content || complaint, options))
      );
      results.push(...batchResults);
    } catch (error) {
      console.error(`批次处理失败: ${error.message}`);
      // 继续处理后续批次
    }
  }

  return results;
}

/**
 * 验证分析结果
 * @param {Object} result - 分析结果
 * @returns {boolean} 是否有效
 */
function validateAnalysisResult(result) {
  const requiredFields = [
    'originalComplaint',
    'realIntent',
    'serviceTouchpoints',
    'problemType',
    'actionableItems',
  ];

  for (const field of requiredFields) {
    if (!result[field]) {
      throw new Error(`缺少必需字段: ${field}`);
    }
  }

  return true;
}

/**
 * 清理分析结果（确保输出格式一致）
 * @param {Object} result - 原始分析结果
 * @returns {Object} 清理后的结果
 */
function cleanAnalysisResult(result) {
  return {
    originalComplaint: result.originalComplaint || '',
    realIntent: result.realIntent || '',
    serviceTouchpoints: Array.isArray(result.serviceTouchpoints) ? result.serviceTouchpoints : [],
    problemType: {
      primary: result.problemType?.primary || '未知',
      secondary: Array.isArray(result.problemType?.secondary) ? result.problemType.secondary : [],
    },
    actionableItems: Array.isArray(result.actionableItems)
      ? result.actionableItems.map(item => ({
          item: item.item || '',
          priority: item.priority || '中',
          reason: item.reason || '',
        }))
      : [],
    metadata: {
      sentiment: result.metadata?.sentiment || '中性',
      urgency: result.metadata?.urgency || '中',
      keywords: Array.isArray(result.metadata?.keywords) ? result.metadata.keywords : [],
    },
  };
}

/**
 * 获取可用模型列表
 * @returns {Object} 模型列表
 */
function getAvailableModels() {
  return {
    anthropic: [
      'claude-3-5-sonnet-20241022',
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307',
    ],
    openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  };
}

/**
 * 加载自定义 Prompt
 * @param {string} promptPath - Prompt 文件路径
 * @returns {string|null} Prompt 内容
 */
function loadPromptFromFile(promptPath) {
  try {
    return fs.readFileSync(promptPath, 'utf-8');
  } catch (error) {
    console.error('加载 Prompt 文件失败:', error.message);
    return null;
  }
}

export default {
  initLLM,
  getDefaultPrompt,
  buildPrompt,
  analyzeComplaint,
  analyzeBatch,
  validateAnalysisResult,
  cleanAnalysisResult,
  getAvailableModels,
  loadPromptFromFile,
  promptTemplate,
};
