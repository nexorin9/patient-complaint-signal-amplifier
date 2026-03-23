/**
 * 意图转换模块
 * 将 LLM 输出转换为可执行改进清单
 */

/**
 * 问题类型分类字典
 */
const problemTypeDictionary = {
  态度问题: ['态度', '服务态度', '不耐烦', '冷漠', '指责', '吼叫', '不礼貌', '爱答不理', '凶'],
  等待问题: ['排队', '等待', '等候', '排队时间', '等很久', '久了', '慢', '号源', '难挂号'],
  效果问题: ['效果', '治疗', '疗效', '不好', '没解决', '恶化', '误诊', '错诊', '负作用'],
  收费问题: ['收费', '费用', '贵', '贵了', '不明', '多收', '重复收费', '不透明', '价格'],
  环境问题: ['环境', '卫生', '嘈杂', '拥挤', '差', '乱', '设施', '老旧', '不舒服'],
  流程问题: ['流程', '手续', '复杂', '繁琐', '不清', '.repeat', '来回', '跑多次', '指南'],
};

/**
 * 解析 LLM 响应 JSON
 * @param {string} response - LLM 原始响应
 * @returns {Object} 解析后的数据
 */
function parseLLMResponse(response) {
  if (typeof response === 'object') {
    return response; // 已经是对象
  }

  try {
    return JSON.parse(response);
  } catch (error) {
    console.warn('解析 JSON 失败，尝试提取 JSON 片段');

    // 尝试提取 JSON 片段
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    const wrappedError = new Error('无法解析 LLM 响应: ' + error.message);
    wrappedError.cause = error;
    throw wrappedError;
  }
}

/**
 * 提取原始意图
 * @param {Object} data - LLM 分析数据
 * @returns {string} 原始意图
 */
function extractIntent(data) {
  if (!data) return '';

  // 优先使用 realIntent，回退到其他字段
  return data.realIntent || data.intent || data.primaryIntent || '';
}

/**
 * 提取服务触点
 * @param {Object} data - LLM 分析数据
 * @returns {Array} 服务触点数组
 */
function extractTouchpoints(data) {
  if (!data || !Array.isArray(data.serviceTouchpoints)) {
    return [];
  }

  return data.serviceTouchpoints;
}

/**
 * 提取可执行改进项
 * @param {Object} data - LLM 分析数据
 * @returns {Array} 改进项数组
 */
function extractActionableItems(data) {
  if (!data || !Array.isArray(data.actionableItems)) {
    return [];
  }

  return data.actionableItems.map(item => ({
    item: item.item || item.description || '',
    priority: item.priority || '中',
    reason: item.reason || item.explanation || '',
  }));
}

/**
 * 计算改进优先级
 * @param {Object} data - LLM 分析数据
 * @returns {number} 优先级分数 (0-10)
 */
function generateImpactScore(data) {
  if (!data) return 0;

  let score = 5; // 默认分数

  // 基于紧急程度调整分数
  if (data.metadata?.urgency === '高') score += 2;
  if (data.metadata?.urgency === '低') score -= 2;

  // 基于问题类型调整分数
  const problemTypes = data.problemType?.primary || '';
  const problemTypesSecondary = data.problemType?.secondary || [];

  const highPriorityTypes = ['态度问题', '效果问题'];
  const mediumPriorityTypes = ['等待问题', '收费问题'];
  const lowPriorityTypes = ['环境问题', '流程问题'];

  if (highPriorityTypes.some(type => problemTypes.includes(type))) score += 2;
  if (mediumPriorityTypes.some(type => problemTypes.includes(type))) score += 1;
  if (lowPriorityTypes.some(type => problemTypes.includes(type))) score -= 1;

  // 基于改进项数量调整分数
  const items = extractActionableItems(data);
  if (items.length >= 3) score += 1;
  if (items.length === 0) score -= 2;

  // 基于_sentiment 调整分数
  if (data.metadata?.sentiment === '正面') score += 1;
  if (data.metadata?.sentiment === '负面') score += 1; // 负面投诉通常更紧急

  // 限制分数范围
  return Math.max(1, Math.min(10, score));
}

/**
 * 分类问题类型
 * @param {string} primaryType - 主要问题类型
 * @returns {Object} 分类结果
 */
function classifyProblemType(primaryType) {
  if (!primaryType) {
    return { category: '未知', subCategories: [] };
  }

  // 查找匹配的分类
  for (const [category, keywords] of Object.entries(problemTypeDictionary)) {
    if (keywords.some(keyword => primaryType.includes(keyword))) {
      return { category, subCategories: [] };
    }
  }

  return { category: primaryType, subCategories: [] };
}

/**
 * 提取问题类型
 * @param {Object} data - LLM 分析数据
 * @returns {Object} 问题类型信息
 */
function extractProblemType(data) {
  if (!data || !data.problemType) {
    return { primary: '未知', secondary: [] };
  }

  const primary = data.problemType.primary || data.problemType.main || '';
  const secondary = Array.isArray(data.problemType.secondary) ? data.problemType.secondary : [];

  return { primary, secondary };
}

/**
 * 提取关键词
 * @param {Object} data - LLM 分析数据
 * @returns {Array} 关键词数组
 */
function extractKeywords(data) {
  if (!data || !Array.isArray(data.metadata?.keywords)) {
    return [];
  }

  return data.metadata.keywords;
}

/**
 * 提取情绪倾向
 * @param {Object} data - LLM 分析数据
 * @returns {string} 情绪倾向
 */
function extractSentiment(data) {
  if (!data || !data.metadata) {
    return '中性';
  }

  return data.metadata.sentiment || '中性';
}

/**
 * 提取紧急程度
 * @param {Object} data - LLM 分析数据
 * @returns {string} 紧急程度
 */
function extractUrgency(data) {
  if (!data || !data.metadata) {
    return '中';
  }

  return data.metadata.urgency || '中';
}

/**
 * 计算统计信息
 * @param {Array} analyses - 分析结果数组
 * @returns {Object} 统计信息
 */
function calculateStatistics(analyses) {
  if (!Array.isArray(analyses) || analyses.length === 0) {
    return {
      total: 0,
      avgScore: 0,
      typeDistribution: {},
      priorityDistribution: {},
    };
  }

  const total = analyses.length;
  let totalScore = 0;

  const typeDistribution = {};
  const priorityDistribution = {};

  analyses.forEach(analysis => {
    // 计算平均分
    const score = generateImpactScore(analysis);
    totalScore += score;

    // 统计问题类型
    const problemType = extractProblemType(analysis);
    if (problemType.primary) {
      typeDistribution[problemType.primary] = (typeDistribution[problemType.primary] || 0) + 1;
    }

    // 统计优先级
    const items = extractActionableItems(analysis);
    items.forEach(item => {
      const priority = item.priority || '中';
      priorityDistribution[priority] = (priorityDistribution[priority] || 0) + 1;
    });
  });

  return {
    total,
    avgScore: (totalScore / total).toFixed(1),
    typeDistribution,
    priorityDistribution,
  };
}

/**
 * 提取完整分析数据
 * @param {Object} data - LLM 分析数据
 * @returns {Object} 提取的数据
 */
function extractAll(data) {
  if (!data) return {};

  return {
    originalComplaint: data.originalComplaint || '',
    realIntent: extractIntent(data),
    serviceTouchpoints: extractTouchpoints(data),
    problemType: extractProblemType(data),
    actionableItems: extractActionableItems(data),
    keywords: extractKeywords(data),
    sentiment: extractSentiment(data),
    urgency: extractUrgency(data),
    impactScore: generateImpactScore(data),
  };
}

/**
 * 生成分类报告
 * @param {Array} analyses - 分析结果数组
 * @returns {Object} 分类报告
 */
function generateCategoryReport(analyses) {
  if (!Array.isArray(analyses) || analyses.length === 0) {
    return { categories: {}, summary: {} };
  }

  const categories = {};
  const totalScores = [];

  analyses.forEach(analysis => {
    const problemType = extractProblemType(analysis);
    const score = generateImpactScore(analysis);
    const items = extractActionableItems(analysis);
    const sentiment = extractSentiment(analysis);

    // 初始化分类
    problemType.primary = problemType.primary || '未知';
    if (!categories[problemType.primary]) {
      categories[problemType.primary] = {
        count: 0,
        totalScore: 0,
        samples: [],
        items: [],
      };
    }

    // 累加数据
    categories[problemType.primary].count += 1;
    categories[problemType.primary].totalScore += score;
    categories[problemType.primary].items.push(...items);

    // 保存样本（最多 2 个）
    if (categories[problemType.primary].samples.length < 2) {
      categories[problemType.primary].samples.push({
        intent: extractIntent(analysis),
        touchpoints: extractTouchpoints(analysis),
      });
    }

    totalScores.push(score);
  });

  // 计算平均分
  Object.keys(categories).forEach(category => {
    const cat = categories[category];
    cat.avgScore = (cat.totalScore / cat.count).toFixed(1);
  });

  // 计算总体统计
  const summary = {
    total: analyses.length,
    avgScore: (totalScores.reduce((a, b) => a + b, 0) / totalScores.length).toFixed(1),
    categoryCount: Object.keys(categories).length,
  };

  return { categories, summary };
}

/**
 * 将问题类型转换为中文分类
 * @param {string} type - 问题类型
 * @returns {string} 中文分类
 */
function toChineseType(type) {
  if (!type) return '未知';

  for (const [category, keywords] of Object.entries(problemTypeDictionary)) {
    if (keywords.some(keyword => type.includes(keyword))) {
      return category;
    }
  }

  // 如果没有匹配到，直接返回
  const typeMap = {
    态度: '态度问题',
    等待: '等待问题',
    效果: '效果问题',
    收费: '收费问题',
    环境: '环境问题',
    流程: '流程问题',
    服务: '态度问题',
    排队: '等待问题',
  };

  for (const [key, value] of Object.entries(typeMap)) {
    if (type.includes(key)) return value;
  }

  return type;
}

/**
 * 按类型分类分析结果
 * @param {Array} analyses - 分析结果数组
 * @returns {Object} 分类后的结果
 */
function classifyByType(analyses) {
  const result = {};

  analyses.forEach(analysis => {
    const problemType = extractProblemType(analysis);
    const type = toChineseType(problemType.primary);

    if (!result[type]) {
      result[type] = [];
    }

    result[type].push({
      analysis: analysis,
      intent: extractIntent(analysis),
      items: extractActionableItems(analysis),
    });
  });

  return result;
}

/**
 * 生成优先级排序
 * @param {Array} analyses - 分析结果数组
 * @returns {Array} 按优先级排序的数组
 */
function sortByPriority(analyses) {
  return analyses
    .map(analysis => ({
      analysis,
      score: generateImpactScore(analysis),
    }))
    .sort((a, b) => b.score - a.score);
}

export default {
  parseLLMResponse,
  extractIntent,
  extractTouchpoints,
  extractActionableItems,
  generateImpactScore,
  classifyProblemType,
  extractProblemType,
  extractKeywords,
  extractSentiment,
  extractUrgency,
  calculateStatistics,
  extractAll,
  generateCategoryReport,
  classifyByType,
  sortByPriority,
  toChineseType,
  problemTypeDictionary,
};
