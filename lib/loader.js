/**
 * 数据加载模块
 * 支持从 CSV、Excel、API 加载投诉数据
 * 包含大文件流式处理和内存优化
 */

import fs from 'fs';
import path from 'path';
import csvParser from 'csv-parser';
import xlsx from 'xlsx';
import jschardet from 'jschardet';

/**
 * 监控内存使用情况
 * @returns {Object} 内存使用信息
 */
function getMemoryUsage() {
  const usage = process.memoryUsage();
  return {
    heapUsed: (usage.heapUsed / 1024 / 1024).toFixed(2),
    heapTotal: (usage.heapTotal / 1024 / 1024).toFixed(2),
    rss: (usage.rss / 1024 / 1024).toFixed(2),
    external: (usage.external / 1024 / 1024).toFixed(2),
  };
}

/**
 * 检查内存是否超过阈值
 * @param {number} thresholdMB - 内存阈值（MB）
 * @returns {boolean} 是否超过阈值
 */
function isMemoryOverLimit(thresholdMB = 500) {
  const usage = getMemoryUsage();
  return parseFloat(usage.heapUsed) > thresholdMB;
}

/**
 * 等待垃圾回收
 */
async function waitGarbageCollect() {
  // 强制触发垃圾回收（需要 --expose-gc 参数）
  // eslint-disable-next-line no-undef
  if (typeof global.gc === 'function') {
    // eslint-disable-next-line no-undef
    global.gc();
  }
  // 等待一小段时间让 GC 完成
  await new Promise(resolve => setTimeout(resolve, 100));
}

/**
 * 检测文件编码
 * @param {Buffer} buffer - 文件缓冲区
 * @returns {string} 编码名称
 */
function detectEncoding(buffer) {
  try {
    const result = jschardet.detect(buffer);
    return result.encoding;
  } catch (error) {
    console.error('编码检测失败:', error.message);
    return 'utf-8';
  }
}

/**
 * 读取文件内容（自动检测编码）
 * @param {string} filePath - 文件路径
 * @returns {Promise<string>} 文件内容
 */
function readFileWithEncoding(filePath) {
  return new Promise((resolve, reject) => {
    fs.readFile(filePath, (err, buffer) => {
      if (err) {
        reject(err);
        return;
      }

      const encoding = detectEncoding(buffer);
      console.log(`检测到文件编码: ${encoding}`);

      try {
        const content = buffer.toString(encoding);
        resolve(content);
      } catch (convertError) {
        // 如果指定编码失败，尝试 utf-8
        console.log(`编码 ${encoding} 转换失败，尝试使用 utf-8`);
        try {
          resolve(buffer.toString('utf-8'));
        } catch (utf8Error) {
          reject(utf8Error);
        }
      }
    });
  });
}

/**
 * 读取 CSV 文件
 * @param {string} filePath - CSV 文件路径
 * @returns {Promise<Array>} 投诉数据数组
 */
async function loadCSV(filePath) {
  return new Promise((resolve, reject) => {
    const complaints = [];

    if (!fs.existsSync(filePath)) {
      reject(new Error(`文件不存在: ${filePath}`));
      return;
    }

    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('headers', headers => {
        console.log(`CSV 表头: ${headers.join(', ')}`);
      })
      .on('data', row => {
        // 标准化数据格式
        const complaint = {
          id: row.id || row.ID || row.complaint_id || complaints.length + 1,
          content: row.content || row.complaint || row.content || '',
          timestamp: row.timestamp || row.time || row.date || new Date().toISOString(),
          source: row.source || row.channel || row.from || '未知',
          raw: row,
        };

        // 验证投诉内容
        if (!complaint.content || complaint.content.trim() === '') {
          console.warn(`跳过无效投诉 (ID: ${complaint.id}): 内容为空`);
          return;
        }

        complaints.push(complaint);
      })
      .on('end', () => {
        console.log(`成功加载 ${complaints.length} 条投诉数据`);
        resolve(complaints);
      })
      .on('error', error => {
        reject(new Error(`CSV 解析失败: ${error.message}`));
      });
  });
}

/**
 * 读取 Excel 文件
 * @param {string} filePath - Excel 文件路径
 * @returns {Promise<Array>} 投诉数据数组
 */
async function loadExcel(filePath) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(filePath)) {
      reject(new Error(`文件不存在: ${filePath}`));
      return;
    }

    try {
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      // 转换为 JSON
      const data = xlsx.utils.sheet_to_json(worksheet);

      const complaints = data.map((row, index) => {
        // 查找可能的字段名（支持中英文）
        const content = row.content || row.complaint || row.complaint_content || row.投诉内容 || '';
        const id = row.id || row.ID || row.complaint_id || row.编号 || index + 1;
        const timestamp =
          row.timestamp || row.time || row.date || row.时间 || new Date().toISOString();
        const source = row.source || row.channel || row.from || row.来源 || '未知';

        return {
          id,
          content: content || '',
          timestamp,
          source,
          raw: row,
        };
      });

      // 过滤无效投诉
      const validComplaints = complaints.filter(c => c.content && c.content.trim() !== '');

      console.log(`成功加载 ${validComplaints.length} 条投诉数据 (Excel)`);
      resolve(validComplaints);
    } catch (error) {
      reject(new Error(`Excel 解析失败: ${error.message}`));
    }
  });
}

/**
 * 从 API 加载数据
 * @param {string} apiUrl - API 地址
 * @param {string} apiKey - API 密钥（可选）
 * @returns {Promise<Array>} 投诉数据数组
 */
async function loadAPI(apiUrl, apiKey = null) {
  return new Promise((resolve, reject) => {
    // TODO: 实现 API 调用逻辑
    // 由于需要网络请求，暂时返回 mock 数据
    console.warn('API 加载功能待实现，返回示例数据');

    resolve([
      {
        id: 1,
        content: '这是一个示例投诉数据，实际数据将从 API 获取',
        timestamp: new Date().toISOString(),
        source: 'API',
        raw: {},
      },
    ]);
  });
}

/**
 * 统一的数据加载接口
 * @param {Object} options - 加载选项
 * @param {string} options.input - 输入文件路径或 API 地址
 * @param {string} options.format - 格式：csv/excel/api
 * @param {string} options.apiKey - API 密钥（可选）
 * @returns {Promise<Array>} 投诉数据数组
 */
async function loadData(options) {
  const { input, format = 'csv', apiKey = null } = options;

  console.log(`开始加载数据: ${input} (格式: ${format})`);

  let complaints;

  switch (format.toLowerCase()) {
    case 'csv':
      complaints = await loadCSV(input);
      break;
    case 'excel':
    case 'xlsx':
      complaints = await loadExcel(input);
      break;
    case 'api':
      complaints = await loadAPI(input, apiKey);
      break;
    default:
      throw new Error(`不支持的格式: ${format}`);
  }

  // 数据验证
  if (!Array.isArray(complaints) || complaints.length === 0) {
    throw new Error('没有加载到有效数据');
  }

  // 打印样本和内存信息
  console.log('\n数据样本:');
  complaints.slice(0, 2).forEach((c, i) => {
    console.log(`  [${i + 1}] ID: ${c.id}, 内容: ${c.content.substring(0, 30)}...`);
  });
  console.log(`\n内存使用: ${getMemoryUsage().heapUsed} MB / ${getMemoryUsage().rss} MB RSS`);

  return complaints;
}

/**
 * 流式加载 CSV（适用于大文件）
 * @param {Object} options - 加载选项
 * @param {string} options.input - 文件路径
 * @param {number} options.chunkSize - 分块大小
 * @param {function} options.onProgress - 进度回调 (current, total)
 * @param {function} options.onChunk - 每块处理回调 (chunk, index)
 * @param {number} options.memoryThreshold - 内存阈值（MB）
 * @returns {Promise<Array>} 分批处理的承诺数组
 */
async function streamCSV(options) {
  const { input, chunkSize = 100, onProgress = null, onChunk = null, memoryThreshold = 400 } = options;

  if (!fs.existsSync(input)) {
    throw new Error(`文件不存在: ${input}`);
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let rowCount = 0;
    let chunk = [];
    let chunkIndex = 0;

    fs.createReadStream(input)
      .pipe(csvParser())
      .on('headers', headers => {
        console.log(`CSV 表头: ${headers.join(', ')}`);
      })
      .on('data', row => {
        // 标准化数据格式
        const complaint = {
          id: row.id || row.ID || row.complaint_id || rowCount + 1,
          content: row.content || row.complaint || row.content || '',
          timestamp: row.timestamp || row.time || row.date || new Date().toISOString(),
          source: row.source || row.channel || row.from || '未知',
          raw: row,
        };

        // 验证投诉内容
        if (!complaint.content || complaint.content.trim() === '') {
          return;
        }

        chunk.push(complaint);
        rowCount++;

        // 检查内存使用
        if (isMemoryOverLimit(memoryThreshold)) {
          console.warn(`内存使用过高 (${getMemoryUsage().heapUsed} MB)，触发垃圾回收...`);
          void waitGarbageCollect();
        }

        // 当 chunk 达到指定大小时输出
        if (chunk.length >= chunkSize) {
          chunkIndex++;
          if (onChunk) {
            onChunk(chunk, chunkIndex);
          }
          if (onProgress) {
            onProgress(rowCount, -1); // -1 表示总数未知
          }
          chunks.push(chunk);
          chunk = [];
        }
      })
      .on('end', () => {
        // 输出剩余数据
        if (chunk.length > 0) {
          if (onChunk) {
            onChunk(chunk, chunkIndex + 1);
          }
          if (onProgress) {
            onProgress(rowCount, rowCount);
          }
          chunks.push(chunk);
        }
        console.log(`流式加载完成，共 ${rowCount} 条数据，生成 ${chunks.length} 个批次`);
        resolve(chunks);
      })
      .on('error', error => {
        reject(new Error(`CSV 流式解析失败: ${error.message}`));
      });
  });
}

/**
 * 分批处理大文件
 * @param {Object} options - 处理选项
 * @param {function} options.processor - 数据处理函数 (chunk) => Promise<Result[]>
 * @param {number} options.chunkSize - 分块大小
 * @param {function} options.onProgress - 进度回调
 * @param {function} options.onResult - 结果回调
 * @returns {Promise<Array>} 所有处理结果
 */
async function processLargeFile(options) {
  const {
    input,
    format = 'csv',
    processor,
    chunkSize = 100,
    onProgress = null,
    onResult = null,
    memoryThreshold = 400,
  } = options;

  if (typeof processor !== 'function') {
    throw new Error('processor 必须是函数');
  }

  const results = [];
  let totalProcessed = 0;
  let chunkIndex = 0;

  console.log(`开始分批处理大文件: ${input}`);
  console.log(`分块大小: ${chunkSize}, 内存阈值: ${memoryThreshold} MB`);

  // 获取所有批次
  const chunks = await streamCSV({ input, chunkSize, memoryThreshold });

  for (const chunk of chunks) {
    chunkIndex++;
    console.log(`处理批次 ${chunkIndex}: ${chunk.length} 条数据...`);

    try {
      const batchResults = await processor(chunk);
      results.push(...batchResults);
      totalProcessed += chunk.length;

      if (onResult) {
        onResult(batchResults, chunkIndex);
      }
      if (onProgress) {
        onProgress(totalProcessed, chunks.length);
      }

      // 清理已处理的chunk
      chunk.length = 0;
    } catch (error) {
      console.error(`批次 ${chunkIndex} 处理失败: ${error.message}`);
      // 继续处理后续批次
    }

    // 定期检查内存
    if (chunkIndex % 5 === 0 && isMemoryOverLimit(memoryThreshold)) {
      console.warn(`批次 ${chunkIndex} 后内存检查: ${getMemoryUsage().heapUsed} MB`);
      void waitGarbageCollect();
    }
  }

  console.log(`分批处理完成，共处理 ${totalProcessed} 条数据`);
  console.log(`最终内存使用: ${getMemoryUsage().heapUsed} MB`);

  return results;
}

/**
 * 验证投诉数据格式
 * @param {Array} complaints - 投诉数据数组
 * @returns {Object} 验证结果
 */
function validateComplaints(complaints) {
  const result = {
    valid: true,
    errors: [],
    warnings: [],
  };

  complaints.forEach((complaint, index) => {
    // 检查投诉内容
    if (!complaint.content || typeof complaint.content !== 'string') {
      result.errors.push(`第 ${index + 1} 条: 缺少有效投诉内容`);
    } else if (complaint.content.trim().length === 0) {
      result.warnings.push(`第 ${index + 1} 条: 投诉内容为空白`);
    }

    // 检查 ID
    if (!complaint.id) {
      result.warnings.push(`第 ${index + 1} 条: 缺少 ID`);
    }
  });

  result.valid = result.errors.length === 0;
  return result;
}

export default {
  loadCSV,
  loadExcel,
  loadAPI,
  loadData,
  validateComplaints,
  detectEncoding,
  readFileWithEncoding,
  streamCSV,
  processLargeFile,
  getMemoryUsage,
  isMemoryOverLimit,
  waitGarbageCollect,
};
