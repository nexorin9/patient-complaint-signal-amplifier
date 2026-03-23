/**
 * 配置加载模块
 * 支持从文件、环境变量加载配置
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import defaultConfig from './default.js';
import { keywords as promptKeywords, buildPrompt } from './prompt.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 加载用户自定义配置文件
 * @param {string} configPath - 配置文件路径
 * @returns {Object} 加载的配置
 */
export async function loadConfig(configPath) {
  if (!configPath) {
    return {};
  }

  try {
    const resolvedPath = path.resolve(configPath);
    if (!fs.existsSync(resolvedPath)) {
      console.warn(`配置文件不存在: ${configPath}`);
      return {};
    }

    const config = await import(`file://${resolvedPath}`);
    return config.default || {};
  } catch (error) {
    console.warn(`加载配置文件失败: ${error.message}`);
    return {};
  }
}

/**
 * 合并配置
 * 优先级：用户配置 > 环境变量 > 默认配置
 * @param {Object} userConfig - 用户自定义配置
 * @returns {Object} 合并后的配置
 */
export function mergeConfig(userConfig = {}) {
  // 从环境变量加载配置
  const envConfig = {
    llm: {
      provider: process.env.LLM_PROVIDER || defaultConfig.llm.provider,
      model: process.env.LLM_MODEL || defaultConfig.llm.model,
      temperature: process.env.LLM_TEMPERATURE
        ? parseFloat(process.env.LLM_TEMPERATURE)
        : defaultConfig.llm.temperature,
      maxTokens: process.env.LLM_MAX_TOKENS
        ? parseInt(process.env.LLM_MAX_TOKENS)
        : defaultConfig.llm.maxTokens,
      endpoint: process.env.LLM_ENDPOINT || defaultConfig.llm.endpoint,
    },
    api: {
      apiKey: process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY || defaultConfig.api.apiKey,
      auth: {
        enable: process.env.AUTH_ENABLE === 'true',
        key: process.env.API_KEY || null,
      },
    },
    service: {
      concurrency: process.env.CONCURRENCY
        ? parseInt(process.env.CONCURRENCY)
        : defaultConfig.service.concurrency,
      maxRetries: process.env.MAX_RETRIES
        ? parseInt(process.env.MAX_RETRIES)
        : defaultConfig.service.maxRetries,
      timeout: process.env.REQUEST_TIMEOUT
        ? parseInt(process.env.REQUEST_TIMEOUT)
        : defaultConfig.service.timeout,
    },
    processing: {
      anonymize: process.env.ANONYMIZE !== 'false',
      batchSize: process.env.BATCH_SIZE
        ? parseInt(process.env.BATCH_SIZE)
        : defaultConfig.processing.batchSize,
      enableCache: process.env.ENABLE_CACHE === 'true',
    },
    output: {
      format: process.env.OUTPUT_FORMAT || defaultConfig.output.format,
      includeStats: process.env.INCLUDE_STATS === 'true',
      includeRaw: process.env.INCLUDE_RAW === 'true',
    },
  };

  // 合并用户配置（覆盖环境变量）
  const merged = deepMerge(defaultConfig, envConfig, userConfig);

  return merged;
}

/**
 * 深度合并对象
 * @param {...Object} sources - 源对象
 * @returns {Object} 合并后的对象
 */
function deepMerge(...sources) {
  const target = {};

  for (const source of sources) {
    if (typeof source !== 'object' || source === null) {
      continue;
    }

    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        const targetValue = target[key];
        const sourceValue = source[key];

        if (
          typeof targetValue === 'object' &&
          targetValue !== null &&
          !Array.isArray(targetValue) &&
          typeof sourceValue === 'object' &&
          sourceValue !== null &&
          !Array.isArray(sourceValue)
        ) {
          target[key] = deepMerge(targetValue, sourceValue);
        } else {
          target[key] = sourceValue;
        }
      }
    }
  }

  return target;
}

/**
 * 保存配置到文件
 * @param {Object} config - 配置对象
 * @param {string} outputPath - 输出路径
 * @returns {boolean} 是否保存成功
 */
export function saveConfig(config, outputPath) {
  try {
    const resolvedPath = path.resolve(outputPath);
    fs.writeFileSync(resolvedPath, JSON.stringify(config, null, 2));
    return true;
  } catch (error) {
    console.error(`保存配置失败: ${error.message}`);
    return false;
  }
}

/**
 * 获取配置模板
 * @returns {Object} 配置模板
 */
export function getConfigTemplate() {
  return {
    llm: {
      provider: 'anthropic',
      model: 'claude-3-5-sonnet-20241022',
      temperature: 0.3,
      maxTokens: 2048,
      endpoint: null,
    },
    api: {
      apiKey: 'YOUR_API_KEY_HERE',
      auth: {
        enable: false,
        key: null,
      },
    },
    service: {
      concurrency: 3,
      maxRetries: 2,
      timeout: 60000,
    },
    processing: {
      anonymize: true,
      batchSize: 10,
      enableCache: false,
    },
    output: {
      format: 'markdown',
      includeStats: false,
      includeRaw: false,
    },
  };
}

/**
 * 生成配置文件示例
 * @param {string} outputPath - 输出路径
 * @returns {boolean} 是否成功
 */
export function generateConfigExample(outputPath) {
  return saveConfig(getConfigTemplate(), outputPath);
}

/**
 * 加载 Prompt 配置
 * @param {string} promptType - 提示词类型
 * @returns {string} Prompt 内容
 */
export function loadPromptConfig(promptType = 'primary') {
  return buildPrompt(promptType);
}

/**
 * 获取提示词关键词
 * @returns {Object} 关键词配置
 */
export function getPromptKeywords() {
  return promptKeywords;
}

// 默认导出 mergeConfig
export default {
  loadConfig,
  mergeConfig,
  deepMerge,
  saveConfig,
  getConfigTemplate,
  generateConfigExample,
  loadPromptConfig,
  getPromptKeywords,
};
