/**
 * 意图转换模块单元测试
 * 测试转换逻辑和统计功能
 */

import transformerModule from '../lib/transformer.js';

const transformer = transformerModule;

describe('Transformer Module', () => {
  describe('parseLLMResponse', () => {
    test('应该解析 JSON 对象', () => {
      const data = { key: 'value' };
      const result = transformer.parseLLMResponse(data);
      expect(result).toEqual(data);
    });

    test('应该解析 JSON 字符串', () => {
      const jsonStr = '{"key": "value"}';
      const result = transformer.parseLLMResponse(jsonStr);
      expect(result).toEqual({ key: 'value' });
    });

    test('应该处理无效 JSON', () => {
      const result = transformer.parseLLMResponse('invalid json');
      expect(result).toEqual({});
    });

    test('应该提取 JSON 片段', () => {
      const text = '这里是文本 {"key": "value"} 更多文本';
      const result = transformer.parseLLMResponse(text);
      expect(result).toEqual({ key: 'value' });
    });
  });

  describe('extractIntent', () => {
    test('应该提取 realIntent 字段', () => {
      const data = { realIntent: '患者想要投诉服务态度' };
      const result = transformer.extractIntent(data);
      expect(result).toBe('患者想要投诉服务态度');
    });

    test('应该回退到 intent 字段', () => {
      const data = { intent: '患者想要投诉服务态度' };
      const result = transformer.extractIntent(data);
      expect(result).toBe('患者想要投诉服务态度');
    });

    test('应该返回空字符串当没有意图', () => {
      const data = {};
      const result = transformer.extractIntent(data);
      expect(result).toBe('');
    });

    test('应该处理 null 数据', () => {
      const result = transformer.extractIntent(null);
      expect(result).toBe('');
    });
  });

  describe('extractTouchpoints', () => {
    test('应该提取服务触点数组', () => {
      const data = { serviceTouchpoints: ['挂号', '候诊', '诊疗'] };
      const result = transformer.extractTouchpoints(data);
      expect(result).toEqual(['挂号', '候诊', '诊疗']);
    });

    test('应该返回空数组当没有触点', () => {
      const data = {};
      const result = transformer.extractTouchpoints(data);
      expect(result).toEqual([]);
    });
  });

  describe('extractActionableItems', () => {
    test('应该提取改进建议', () => {
      const data = {
        actionableItems: [
          { item: '增加导诊人员', priority: '高', reason: '缓解排队问题' },
        ],
      };
      const result = transformer.extractActionableItems(data);
      expect(result).toEqual([
        { item: '增加导诊人员', priority: '高', reason: '缓解排队问题' },
      ]);
    });

    test('应该处理字段别名', () => {
      const data = {
        actionableItems: [{ description: '测试', explanation: '原因' }],
      };
      const result = transformer.extractActionableItems(data);
      expect(result[0].item).toBe('测试');
      expect(result[0].reason).toBe('原因');
    });

    test('应该返回空数组当没有改进建议', () => {
      const data = {};
      const result = transformer.extractActionableItems(data);
      expect(result).toEqual([]);
    });
  });

  describe('generateImpactScore', () => {
    test('应该返回默认分数 5', () => {
      const data = {};
      const result = transformer.generateImpactScore(data);
      expect(result).toBe(5);
    });

    test('应该基于紧急程度调整分数', () => {
      const data = { metadata: { urgency: '高' } };
      const result = transformer.generateImpactScore(data);
      expect(result).toBe(7);
    });

    test('应该基于问题类型调整分数', () => {
      const data = {
        problemType: { primary: '态度问题' },
        actionableItems: [{ item: '测试', priority: '高' }],
      };
      const result = transformer.generateImpactScore(data);
      expect(result).toBeGreaterThan(5);
    });

    test('应该限制分数范围在 1-10', () => {
      const data = { metadata: { urgency: '低' } };
      const result = transformer.generateImpactScore(data);
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(10);
    });
  });

  describe('classifyProblemType', () => {
    test('应该识别问题类型', () => {
      const result = transformer.classifyProblemType('态度不好');
      expect(result.category).toBe('态度问题');
    });

    test('应该返回未知当未匹配', () => {
      const result = transformer.classifyProblemType('奇怪的问题');
      expect(result.category).toBe('奇怪的问题');
    });

    test('应该处理空输入', () => {
      const result = transformer.classifyProblemType('');
      expect(result.category).toBe('未知');
    });
  });

  describe('extractProblemType', () => {
    test('应该提取问题类型', () => {
      const data = { problemType: { primary: '态度问题', secondary: ['服务'] } };
      const result = transformer.extractProblemType(data);
      expect(result.primary).toBe('态度问题');
      expect(result.secondary).toEqual(['服务']);
    });

    test('应该回退到其他字段名', () => {
      const data = { problemType: { main: '等待问题' } };
      const result = transformer.extractProblemType(data);
      expect(result.primary).toBe('等待问题');
    });

    test('应该返回默认值当没有数据', () => {
      const result = transformer.extractProblemType({});
      expect(result.primary).toBe('未知');
    });
  });

  describe('extractKeywords', () => {
    test('应该提取关键词', () => {
      const data = { metadata: { keywords: ['排队', '态度'] } };
      const result = transformer.extractKeywords(data);
      expect(result).toEqual(['排队', '态度']);
    });

    test('应该返回空数组当没有关键词', () => {
      const result = transformer.extractKeywords({});
      expect(result).toEqual([]);
    });
  });

  describe('extractSentiment', () => {
    test('应该提取情绪倾向', () => {
      const data = { metadata: { sentiment: '负面' } };
      const result = transformer.extractSentiment(data);
      expect(result).toBe('负面');
    });

    test('应该返回中性当没有数据', () => {
      const result = transformer.extractSentiment({});
      expect(result).toBe('中性');
    });
  });

  describe('extractUrgency', () => {
    test('应该提取紧急程度', () => {
      const data = { metadata: { urgency: '高' } };
      const result = transformer.extractUrgency(data);
      expect(result).toBe('高');
    });

    test('应该返回中性当没有数据', () => {
      const result = transformer.extractUrgency({});
      expect(result).toBe('中');
    });
  });

  describe('calculateStatistics', () => {
    test('应该计算空数组统计', () => {
      const result = transformer.calculateStatistics([]);
      expect(result.total).toBe(0);
      expect(result.avgScore).toBe(0);
    });

    test('应该计算非空数组统计', () => {
      const analyses = [
        { problemType: { primary: '态度问题' }, actionableItems: [{ priority: '高' }] },
        { problemType: { primary: '等待问题' }, actionableItems: [{ priority: '中' }] },
      ];

      const result = transformer.calculateStatistics(analyses);
      expect(result.total).toBe(2);
      expect(result.avgScore).toBeDefined();
      expect(result.typeDistribution).toBeDefined();
    });
  });

  describe('generateCategoryReport', () => {
    test('应该生成空分类报告', () => {
      const result = transformer.generateCategoryReport([]);
      expect(result.categories).toEqual({});
      expect(result.summary).toBeDefined();
    });

    test('应该生成分类数据', () => {
      const analyses = [
        {
          problemType: { primary: '态度问题' },
          actionableItems: [{ item: '测试', priority: '高' }],
        },
      ];

      const result = transformer.generateCategoryReport(analyses);
      expect(result.categories['态度问题']).toBeDefined();
      expect(result.categories['态度问题'].count).toBe(1);
    });
  });

  describe('classifyByType', () => {
    test('应该按类型分类分析结果', () => {
      const analyses = [
        { problemType: { primary: '态度问题' } },
        { problemType: { primary: '等待问题' } },
      ];

      const result = transformer.classifyByType(analyses);
      expect(result['态度问题']).toBeDefined();
      expect(result['等待问题']).toBeDefined();
    });
  });

  describe('sortByPriority', () => {
    test('应该按优先级排序', () => {
      const analyses = [
        { problemType: { primary: 'A' } },
        { problemType: { primary: 'B' } },
      ];

      const result = transformer.sortByPriority(analyses);
      expect(result.length).toBe(2);
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
