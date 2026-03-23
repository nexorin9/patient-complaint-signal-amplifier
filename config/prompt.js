/**
 * 提示词配置文件
 * 包含 LLM 分析提示词模板和关键词配置
 */

// 主提示词模板
export const primaryPrompt = `你是一名医院患者投诉分析专家。请分析以下患者投诉文本，提取：

1. **真实意图**：患者真正的诉求是什么？
2. **服务触点**：在哪些环节出现了问题？
3. **问题类型**：属于哪类问题？（态度/等待/效果/收费/环境/流程）
4. **改进项**：具体可执行的改进建议

输出格式（JSON）：
{
  "realIntent": "患者的真实诉求",
  "serviceTouchpoints": ["触点1", "触点2"],
  "problemType": {
    "primary": "主要问题类型",
    "secondary": ["次要问题类型"]
  },
  "actionableItems": [
    {
      "item": "可执行的改进建议",
      "priority": "高/中/低",
      "reason": "为什么这个改进重要"
    }
  ],
  "metadata": {
    "urgency": "高/中/低",
    "sentiment": "负面/中性/正面",
    "keywords": ["关键词1", "关键词2"]
  }
}

要求：
- 基于投诉文本内容进行分析
- 改进项必须具体、可执行
- 问题类型必须从给定类别中选择
- 至少提供 2 个改进建议`;

// 批量分析提示词模板
export const batchPrompt = `你是一名医院患者投诉批量分析专家。请分析以下若干条患者投诉，提取：

1. **真实意图汇总**：患者们最关心的总体诉求是什么？
2. **服务触点汇总**：哪些服务环节最常出现问题？
3. **问题类型分布**：各类问题的比例是多少？
4. **改进项汇总**：跨投诉的共性改进建议

输出格式（JSON）：
{
  "summary": {
    "realIntent": "总体诉求",
    "touchpoints": ["触点1", "触点2"],
    "problemTypeDistribution": {
      "态度问题": 0.3,
      "等待问题": 0.25,
      "效果问题": 0.2,
      "收费问题": 0.15,
      "环境问题": 0.05,
      "流程问题": 0.05
    },
    "topActionableItems": [
      {
        "item": "高频改进建议",
        "frequency": 5,
        "priority": "高/中/低"
      }
    ]
  }
}`;

// 单条分析提示词（简化版）
export const singlePrompt = `请分析这条患者投诉：

{complaint}

输出 JSON 格式：
{
  "realIntent": "",
  "serviceTouchpoints": [],
  "problemType": {"primary": "", "secondary": []},
  "actionableItems": [{"item": "", "priority": "", "reason": ""}],
  "metadata": {"urgency": "", "sentiment": "", "keywords": []}
}`;

/**
 * 自定义关键词配置
 * 用于问题类型匹配和关键词提取
 */
export const keywords = {
  // 态度问题关键词
  attitude: ['态度', '服务态度', '不耐烦', '冷漠', '指责', '吼叫', '不礼貌', '爱答不理', '凶', '难听', '讽刺', '挖苦'],

  // 等待问题关键词
  waiting: ['排队', '等待', '等候', '排队时间', '等很久', '久了', '慢', '号源', '难挂号', '排队久', '太久', '长时间'],

  // 效果问题关键词
  effect: ['效果', '治疗', '疗效', '不好', '没解决', '恶化', '误诊', '错诊', '负作用', '不见好', '复发', '没用'],

  // 收费问题关键词
  charging: ['收费', '费用', '贵', '贵了', '不明', '多收', '重复收费', '不透明', '价格'],

  // 环境问题关键词
  environment: ['环境', '卫生', '嘈杂', '拥挤', '差', '乱', '设施', '老旧', '不舒服', '吵', '脏', '破旧'],

  // 流程问题关键词
  process: ['流程', '手续', '复杂', '繁琐', '不清', '来回', '跑多次', '指南', '不知道', '莫名其妙'],

  // 严重程度关键词
  urgency: {
    high: ['必须', '立即', '马上', '严重', '危急', '不能', '不要', '可怕', '无法忍受'],
    medium: ['希望', '建议', '可以', '应该', '最好', '考虑'],
    low: ['感觉', '觉得', '可能', '也许', '大致', '好像'],
  },
};

/**
 * 提示词构建函数
 */
export function buildPrompt(type = 'primary', complaints = []) {
  switch (type) {
    case 'batch':
      return batchPrompt;
    case 'single':
      return singlePrompt.replace('{complaint}', complaints[0] || '');
    case 'primary':
    default:
      return primaryPrompt;
  }
}

/**
 * 获取问题类型关键词
 */
export function getProblemTypeKeywords() {
  return {
    态度问题: keywords.attitude,
    等待问题: keywords.waiting,
    效果问题: keywords.effect,
    收费问题: keywords.charging,
    环境问题: keywords.environment,
    流程问题: keywords.process,
  };
}

/**
 * 获取严重程度关键词
 */
export function getUrgencyKeywords() {
  return keywords.urgency;
}

export default {
  primaryPrompt,
  batchPrompt,
  singlePrompt,
  keywords,
  buildPrompt,
  getProblemTypeKeywords,
  getUrgencyKeywords,
};
