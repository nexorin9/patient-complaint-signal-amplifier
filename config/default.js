/**
 * 默认配置文件
 * 包含 LLM 模型、API、Prompt 等默认配置
 */

export default {
  // LLM 配置
  llm: {
    // API 提供商：anthropic 或 openai
    provider: process.env.LLM_PROVIDER || 'anthropic',
    // 模型名称
    model: process.env.LLM_MODEL || 'claude-3-5-sonnet-20241022',
    // temperature
    temperature: parseFloat(process.env.LLM_TEMPERATURE) || 0.3,
    // max_tokens
    maxTokens: parseInt(process.env.LLM_MAX_TOKENS) || 2048,
    // API endpoint（可用于自定义 endpoint）
    endpoint: process.env.LLM_ENDPOINT || null,
  },

  // API 配置
  api: {
    // API key（从环境变量加载）
    apiKey: process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY || null,
    // 认证 token（用于 Web API）
    auth: {
      enable: process.env.AUTH_ENABLE === 'true' || false,
      // 可通过 --api-key 参数覆盖
      key: null,
    },
  },

  // 云服务配置
  service: {
    concurrency: parseInt(process.env.CONCURRENCY) || 3,
    maxRetries: parseInt(process.env.MAX_RETRIES) || 2,
    timeout: parseInt(process.env.REQUEST_TIMEOUT) || 60000,
  },

  // 数据处理配置
  processing: {
    // 是否启用脱敏
    anonymize: process.env.ANONYMIZE !== 'false',
    // 批处理大小
    batchSize: parseInt(process.env.BATCH_SIZE) || 10,
    // 是否启用缓存
    enableCache: process.env.ENABLE_CACHE === 'true',
  },

  // 输出配置
  output: {
    // 默认输出格式：markdown 或 json
    format: process.env.OUTPUT_FORMAT || 'markdown',
    // 是否包含统计信息
    includeStats: process.env.INCLUDE_STATS === 'true',
    // 是否包含原始数据
    includeRaw: process.env.INCLUDE_RAW === 'true',
  },

  // 配置文件路径（用于覆盖）
  configPath: null,
};
