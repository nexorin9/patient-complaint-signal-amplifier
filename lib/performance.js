/**
 * LLM 分析性能优化模块
 * 提供并行分析、缓存、流式处理和性能测试功能
 */

import fs from 'fs';
import path from 'path';

/**
 * 缓存存储
 */
let analysisCache = new Map();
const cacheFilePath = path.join('logs', 'analysis_cache.json');

/**
 * 从文件加载缓存
 */
function loadCacheFromFile() {
  try {
    if (fs.existsSync(cacheFilePath)) {
      const content = fs.readFileSync(cacheFilePath, 'utf-8');
      const cached = JSON.parse(content);
      analysisCache = new Map(cached);
    }
  } catch (error) {
    console.warn('加载缓存失败:', error.message);
  }
}

/**
 * 保存缓存到文件
 */
function saveCacheToFile() {
  try {
    // 确保 logs 目录存在
    const logsDir = path.dirname(cacheFilePath);
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }

    const cacheArray = Array.from(analysisCache.entries());
    fs.writeFileSync(cacheFilePath, JSON.stringify(cacheArray, null, 2));
  } catch (error) {
    console.warn('保存缓存失败:', error.message);
  }
}

/**
 * 计算内容 hash
 */
function computeHash(content) {
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(16);
}

/**
 * 检查缓存中是否存在
 */
function hasCache(complaintContent) {
  const hash = computeHash(complaintContent);
  return analysisCache.has(hash);
}

/**
 * 从缓存获取结果
 */
function getFromCache(complaintContent) {
  const hash = computeHash(complaintContent);
  return analysisCache.get(hash);
}

/**
 * 保存到缓存
 */
function saveToCache(complaintContent, result) {
  const hash = computeHash(complaintContent);
  analysisCache.set(hash, result);
}

/**
 * 清空缓存
 */
function clearCache() {
  analysisCache.clear();
}

/**
 * 并行批量分析（支持自定义并发数）
 * @param {Array} complaints - 投诉数据数组
 * @param {Object} options - 选项
 * @param {number} options.concurrency - 并发数，默认 3
 * @param {boolean} options.useCache - 是否使用缓存，默认 true
 * @returns {Promise<Array>} 分析结果数组
 */
async function concurrentBatch(analystModule, complaints, options = {}) {
  if (!Array.isArray(complaints) || complaints.length === 0) {
    throw new Error('投诉数组不能为空');
  }

  const concurrency = options.concurrency || 3;
  const useCache = options.useCache !== false;
  const results = [];
  const processedItems = [];

  // 加载缓存
  if (useCache) {
    loadCacheFromFile();
  }

  // 预处理：识别缓存命中的项目
  for (let i = 0; i < complaints.length; i++) {
    const complaint = complaints[i];
    const content = complaint.content || complaint;

    if (useCache && hasCache(content)) {
      const cachedResult = getFromCache(content);
      processedItems.push({
        index: i,
        result: cachedResult,
        cached: true,
      });
    }
  }

  // 移除已缓存的项目
  const pendingComplaints = complaints.filter(complaint => {
    const content = complaint.content || complaint;
    return !useCache || !hasCache(content);
  });

  console.log(`共有 ${processedItems.length} 条使用缓存，${pendingComplaints.length} 条需要分析`);

  // 批量处理未缓存的项目
  for (let i = 0; i < pendingComplaints.length; i += concurrency) {
    const batch = pendingComplaints.slice(i, i + concurrency);

    console.log(
      `处理批次 ${Math.floor(i / concurrency) + 1}/${Math.ceil(pendingComplaints.length / concurrency)} (${batch.length} 条)`
    );

    try {
      const batchResults = await Promise.all(
        batch.map(complaint => analystModule.analyzeComplaint(complaint.content || complaint))
      );

      // 保存到缓存
      if (useCache) {
        batch.forEach((result, idx) => {
          const content = batch[idx].content || batch[idx];
          saveToCache(content, result);
        });
      }

      // 构建结果数组
      batchResults.forEach((result, idx) => {
        // 找到原始位置
        const originalIndex = complaints.findIndex(
          c => (c.content || c) === (batch[idx].content || batch[idx])
        );
        processedItems.push({ index: originalIndex, result, cached: false });
      });
    } catch (error) {
      console.error(`批次处理失败: ${error.message}`);
    }
  }

  // 保存缓存
  if (useCache) {
    saveCacheToFile();
  }

  // 按原始顺序返回结果
  processedItems.sort((a, b) => a.index - b.index);
  return processedItems.map(item => item.result);
}

/**
 * 流式分析（适用于大量数据）
 * @param {Array} complaints - 投诉数据数组
 * @param {Object} options - 选项
 * @param {Function} options.onProgress - 进度回调函数
 * @param {Function} options.onResult - 结果回调函数
 * @param {number} options.chunkSize - 分块大小
 * @returns {Promise<Array>} 分析结果数组
 */
async function streamingBatch(analystModule, complaints, options = {}) {
  if (!Array.isArray(complaints) || complaints.length === 0) {
    throw new Error('投诉数组不能为空');
  }

  const chunkSize = options.chunkSize || 10;
  const onProgress = options.onProgress || ((current, total) => {});
  const onResult = options.onResult || ((result) => {});

  const results = [];
  const totalChunks = Math.ceil(complaints.length / chunkSize);

  for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
    const start = chunkIdx * chunkSize;
    const end = Math.min(start + chunkSize, complaints.length);
    const chunk = complaints.slice(start, end);

    onProgress(chunkIdx + 1, totalChunks, start, end);

    try {
      const chunkResults = await analystModule.analyzeBatch(chunk, { concurrency: 3 });
      results.push(...chunkResults);

      chunkResults.forEach(result => {
        onResult(result);
      });
    } catch (error) {
      console.error(`块处理失败: ${error.message}`);
    }
  }

  return results;
}

/**
 * 性能测试
 * @param {Object} analystModule - 分析模块
 * @param {Array} testComplaints - 测试用投诉数据
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 性能测试报告
 */
async function performanceTest(analystModule, testComplaints, options = {}) {
  const report = {
    timestamp: new Date().toISOString(),
    totalComplaints: testComplaints.length,
    tests: [],
  };

  // 测试 1: 单条处理
  console.log('测试 1: 单条处理耗时...');
  const startTime1 = process.hrtime.bigint();
  const singleResult = await analystModule.analyzeComplaint(testComplaints[0].content || testComplaints[0]);
  const endTime1 = process.hrtime.bigint();
  const singleDuration = Number(endTime1 - startTime1) / 1e9;

  report.tests.push({
    name: 'single-complaint',
    duration: singleDuration.toFixed(3),
    complaintsProcessed: 1,
    throughput: (1 / singleDuration).toFixed(3),
  });

  // 测试 2: 批量处理（并发 3）
  console.log('测试 2: 批量处理（并发 3）...');
  const startTime2 = process.hrtime.bigint();
  await analystModule.analyzeBatch(testComplaints.slice(0, 10), { concurrency: 3 });
  const endTime2 = process.hrtime.bigint();
  const batch2Duration = Number(endTime2 - startTime2) / 1e9;

  report.tests.push({
    name: 'batch-concurrent-3',
    duration: batch2Duration.toFixed(3),
    complaintsProcessed: 10,
    throughput: (10 / batch2Duration).toFixed(3),
    concurrency: 3,
  });

  // 测试 3: 并行批处理
  console.log('测试 3: 并行批处理（新实现）...');
  const startTime3 = process.hrtime.bigint();
  await concurrentBatch(analystModule, testComplaints.slice(0, 20), { concurrency: 3, useCache: false });
  const endTime3 = process.hrtime.bigint();
  const batch3Duration = Number(endTime3 - startTime3) / 1e9;

  report.tests.push({
    name: 'concurrent-batch-concurrent-3',
    duration: batch3Duration.toFixed(3),
    complaintsProcessed: 20,
    throughput: (20 / batch3Duration).toFixed(3),
    concurrency: 3,
  });

  // 测试 4: 流式处理
  console.log('测试 4: 流式处理...');
  const startTime4 = process.hrtime.bigint();
  await streamingBatch(analystModule, testComplaints.slice(0, 15), {
    chunkSize: 5,
    onProgress: (current, total) => {
      console.log(`  处理中: ${current}/${total}`);
    },
  });
  const endTime4 = process.hrtime.bigint();
  const batch4Duration = Number(endTime4 - startTime4) / 1e9;

  report.tests.push({
    name: 'streaming-batch',
    duration: batch4Duration.toFixed(3),
    complaintsProcessed: 15,
    throughput: (15 / batch4Duration).toFixed(3),
    chunkSize: 5,
  });

  // 计算摘要
  report.summary = {
    fastest: report.tests.reduce((min, t) => (t.duration < min.duration ? t : min)).name,
    slowest: report.tests.reduce((max, t) => (t.duration > max.duration ? t : max)).name,
    avgThroughput: (report.tests.reduce((sum, t) => sum + Number(t.throughput), 0) / report.tests.length).toFixed(3),
  };

  return report;
}

/**
 * 导出功能
 */
export default {
  concurrentBatch,
  streamingBatch,
  performanceTest,
  saveToCache,
  getFromCache,
  hasCache,
  clearCache,
  saveCacheToFile,
  loadCacheFromFile,
};
