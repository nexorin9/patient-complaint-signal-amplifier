/**
 * 数据加载模块单元测试
 * 测试 CSV、Excel 文件加载功能
 */

import loaderModule from '../lib/loader.js';

const {
  loadCSV,
  loadExcel,
  loadAPI,
  loadData,
  validateComplaints,
} = loaderModule;

// 测试数据文件路径
const sampleDataPath = 'data/complaint_sample.csv';

describe('Loader Module', () => {
  describe('loadCSV', () => {
    test('应该成功加载 CSV 文件', async () => {
      expect.assertions(2);

      const complaints = await loadCSV(sampleDataPath);

      expect(Array.isArray(complaints)).toBe(true);
      expect(complaints.length).toBeGreaterThan(0);
    });

    test('应该返回格式正确的投诉数据', async () => {
      const complaints = await loadCSV(sampleDataPath);

      const complaint = complaints[0];
      expect(complaint).toHaveProperty('id');
      expect(complaint).toHaveProperty('content');
      expect(complaint).toHaveProperty('timestamp');
      expect(complaint).toHaveProperty('source');
      expect(complaint.content).toBeDefined();
      expect(complaint.content.length).toBeGreaterThan(0);
    });

    test('文件不存在时应该抛出错误', async () => {
      await expect(loadCSV('nonexistent.csv')).rejects.toThrow('文件不存在');
    });
  });

  describe('loadExcel', () => {
    test('应该加载 Excel 文件（如果没有则跳过）', async () => {
      // 这个测试可能因为没有 Excel 文件而跳过
      const excelPath = 'data/complaint_sample.xlsx';
      const fs = require('fs');
      if (!fs.existsSync(excelPath)) {
        expect(true).toBe(true); // 跳过测试
        return;
      }

      const complaints = await loadExcel(excelPath);
      expect(Array.isArray(complaints)).toBe(true);
    });

    test('非 Excel 文件应该抛出错误', async () => {
      await expect(loadExcel(sampleDataPath)).rejects.toThrow();
    });
  });

  describe('loadAPI', () => {
    test('应该返回示例数据', async () => {
      const complaints = await loadAPI('https://example.com/api', 'test-key');
      expect(Array.isArray(complaints)).toBe(true);
      expect(complaints.length).toBe(1);
      expect(complaints[0].source).toBe('API');
    });
  });

  describe('loadData', () => {
    test('应该支持 CSV 格式', async () => {
      const complaints = await loadData({ input: sampleDataPath, format: 'csv' });
      expect(Array.isArray(complaints)).toBe(true);
      expect(complaints.length).toBeGreaterThan(0);
    });

    test('应该支持 Excel 格式', async () => {
      const excelPath = 'data/complaint_sample.xlsx';
      const fs = require('fs');
      if (!fs.existsSync(excelPath)) {
        expect(true).toBe(true); // 跳过测试
        return;
      }

      const complaints = await loadData({ input: excelPath, format: 'xlsx' });
      expect(Array.isArray(complaints)).toBe(true);
    });

    test('不支持的格式应该抛出错误', async () => {
      await expect(loadData({ input: 'test.txt', format: 'txt' })).rejects.toThrow('不支持的格式');
    });
  });

  describe('validateComplaints', () => {
    test('应该验证有效的投诉数据', () => {
      const complaints = [
        { id: 1, content: '这是一条有效的投诉' },
        { id: 2, content: '这是另一条投诉' },
      ];

      const result = validateComplaints(complaints);
      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    test('应该检测无效投诉', () => {
      const complaints = [
        { id: 1, content: '' },
        { id: 2, content: '有效内容' },
      ];

      const result = validateComplaints(complaints);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBe(1);
    });

    test('应该检测缺失 ID', () => {
      const complaints = [
        { content: '投诉内容' },
      ];

      const result = validateComplaints(complaints);
      expect(result.valid).toBe(true); // 没有 ID 只是警告
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });
});
