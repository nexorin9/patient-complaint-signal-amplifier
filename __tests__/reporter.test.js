/**
 * 报告生成模块单元测试
 * 测试报告生成和输出功能
 */

import reporterModule from '../lib/reporter.js';

const {
  generateSingleReport,
  generateSummary,
  formatMarkdown,
  formatJSON,
  outputToFile,
  outputToScreen,
  calculateStatistics,
  createSingleReportObject,
} = reporterModule;

describe('Reporter Module', () => {
  const mockComplaints = [
    {
      id: 1,
      content: '[NAME] 反映挂号排队时间太长',
      timestamp: '2024-01-01T10:00:00Z',
      source: '电话',
    },
    {
      id: 2,
      content: '[NAME] 投诉医生态度不好',
      timestamp: '2024-01-01T11:00:00Z',
      source: '现场',
    },
  ];

  const mockAnalyses = [
    {
      realIntent: '患者希望减少排队时间',
      serviceTouchpoints: ['挂号', '候诊'],
      problemType: { primary: '等待问题', secondary: [] },
      actionableItems: [
        {
          item: '增加挂号窗口',
          priority: '高',
          reason: '缓解排队压力',
        },
      ],
      impactScore: 8,
    },
    {
      realIntent: '患者希望改善服务态度',
      serviceTouchpoints: ['诊疗'],
      problemType: { primary: '态度问题', secondary: [] },
      actionableItems: [
        {
          item: '加强医德培训',
          priority: '高',
          reason: '提升患者满意度',
        },
      ],
      impactScore: 9,
    },
  ];

  describe('generateSingleReport', () => {
    test('应该生成单条投诉报告字符串', () => {
      const complaint = mockComplaints[0];
      const analysis = mockAnalyses[0];

      const report = generateSingleReport(complaint, analysis);

      // 验证返回的是字符串
      expect(typeof report).toBe('string');
      expect(report).toContain('=== 投诉分析报告 ===');
      expect(report).toContain(complaint.content);
      expect(report).toContain(analysis.realIntent);
    });

    test('应该包含投诉ID', () => {
      const report = generateSingleReport(mockComplaints[0], mockAnalyses[0]);
      expect(report).toContain('投诉ID: 1');
    });

    test('应该包含时间戳', () => {
      const report = generateSingleReport(mockComplaints[0], mockAnalyses[0]);
      expect(report).toContain('生成时间');
    });
  });

  describe('createSingleReportObject', () => {
    test('应该生成单条投诉报告对象', () => {
      const complaint = mockComplaints[0];
      const analysis = mockAnalyses[0];

      const report = createSingleReportObject(complaint, analysis);

      expect(report.id).toBe(1);
      expect(report.content).toBe(complaint.content);
      expect(report.realIntent).toBe(analysis.realIntent);
      expect(report.actionableItems.length).toBeGreaterThan(0);
    });

    test('应该包含时间戳字段', () => {
      const report = createSingleReportObject(mockComplaints[0], mockAnalyses[0]);
      expect(report.timestamp).toBeDefined();
    });
  });

  describe('generateSummary', () => {
    test('应该生成汇总报告', () => {
      const report = generateSummary(mockComplaints, mockAnalyses);

      expect(typeof report).toBe('string');
      expect(report).toContain('=== 投诉分析汇总报告 ===');
      expect(report).toContain('投诉总数');
    });

    test('应该包含统计信息', () => {
      const report = generateSummary(mockComplaints, mockAnalyses);
      expect(report).toContain('平均优先级评分');
      expect(report).toContain('问题类型分布');
    });
  });

  describe('formatMarkdown', () => {
    test('应该格式化为 Markdown', () => {
      // 使用 generateSingleReport 生成的对象格式化
      const reportObject = {
        complaint: mockComplaints[0],
        analysis: mockAnalyses[0],
      };
      const markdown = formatMarkdown(reportObject);

      expect(typeof markdown).toBe('string');
      expect(markdown).toContain('原始投诉');
    });

    test('应该包含改进建议', () => {
      // 使用 generateSingleReport 生成的对象格式化
      const reportObject = {
        complaint: mockComplaints[0],
        analysis: mockAnalyses[0],
      };
      const markdown = formatMarkdown(reportObject);

      expect(markdown).toContain('可执行改进项');
    });
  });

  describe('formatJSON', () => {
    test('应该格式化为 JSON', () => {
      // 使用 generateSingleReport 生成的对象格式化
      const reportObject = {
        complaint: mockComplaints[0],
        analysis: mockAnalyses[0],
      };
      const json = formatJSON(reportObject);

      expect(typeof json).toBe('string');
      expect(() => JSON.parse(json)).not.toThrow();
    });
  });

  describe('outputToFile', () => {
    test('应该写入文件', () => {
      const outputPath = './tmp/test_report.md';
      const success = outputToFile('测试内容', outputPath);

      expect(success).toBe(true);

      // 清理
      try {
        const fs = require('fs');
        if (fs.existsSync(outputPath)) {
          fs.unlinkSync(outputPath);
        }
      } catch (e) {
        // 忽略清理错误
      }
    });

    test('目录不存在时应该创建目录并返回 true', () => {
      const outputPath = './nonexistent_dir/test.md';
      const success = outputToFile('测试内容', outputPath);

      expect(success).toBe(true);
      // 清理测试创建的目录
      try {
        const fs = require('fs');
        fs.rmSync('./nonexistent_dir', { recursive: true, force: true });
      } catch (e) {
        // 忽略清理错误
      }
    });
  });

  describe('outputToScreen', () => {
    test('应该输出到屏幕（仅验证不抛出错误）', () => {
      expect(() => {
        outputToScreen('测试输出');
      }).not.toThrow();
    });
  });

  describe('calculateStatistics', () => {
    test('应该计算统计信息', () => {
      const stats = calculateStatistics(mockAnalyses);

      expect(stats.avgScore).toBeDefined();
      expect(stats.itemCount).toBe(2);
    });
  });
});
