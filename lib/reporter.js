/**
 * 报告生成模块
 * 生成可读的分析报告
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 懒加载 puppeteer（仅在需要 PDF 生成时）
let puppeteer = null;
async function loadPuppeteer() {
  if (!puppeteer) {
    puppeteer = await import('puppeteer');
  }
  return puppeteer;
}

/**
 * HTML 模板
 * @param {Object} data - 报告数据
 * @returns {string} HTML 字符串
 */
function generateHTMLTemplate(data) {
  const { report, metadata } = data;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>投诉分析报告</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif;
      line-height: 1.6;
      max-width: 900px;
      margin: 0 auto;
      padding: 40px 20px;
      background: #f5f7fa;
      color: #333;
    }
    .report-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 12px;
      margin-bottom: 30px;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
    }
    .report-header h1 {
      font-size: 28px;
      margin-bottom: 10px;
    }
    .report-header .timestamp {
      opacity: 0.9;
      font-size: 14px;
    }
    .section {
      background: white;
      padding: 25px;
      margin-bottom: 20px;
      border-radius: 10px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }
    .section h2 {
      color: #667eea;
      font-size: 18px;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid #eee;
    }
    .section h3 {
      color: #4a5568;
      font-size: 16px;
      margin: 15px 0 10px;
    }
    .complaint-content {
      background: #f7fafc;
      padding: 15px;
      border-left: 4px solid #667eea;
      margin: 10px 0;
      white-space: pre-wrap;
    }
    .tag {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 12px;
      margin: 4px;
    }
    .tag-primary {
      background: #667eea;
      color: white;
    }
    .tag-secondary {
      background: #764ba2;
      color: white;
    }
    .priority-score {
      font-size: 48px;
      font-weight: bold;
      color: #667eea;
      text-align: center;
    }
    .priority-label {
      text-align: center;
      color: #718096;
      margin-top: 5px;
    }
    ul, ol {
      padding-left: 20px;
    }
    li {
      margin: 8px 0;
    }
    .actionable-item {
      background: #f7fafc;
      padding: 12px;
      margin: 8px 0;
      border-radius: 8px;
      border-left: 4px solid;
    }
    .actionable-item.high {
      border-left-color: #e53e3e;
    }
    .actionable-item.medium {
      border-left-color: #ecc94b;
    }
    .actionable-item.low {
      border-left-color: #38a169;
    }
    .metadata-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
      margin-top: 15px;
    }
    .metadata-item {
      background: #f7fafc;
      padding: 12px;
      border-radius: 8px;
      text-align: center;
    }
    .metadata-item .label {
      font-size: 12px;
      color: #718096;
      margin-bottom: 5px;
    }
    .metadata-item .value {
      font-weight: bold;
      color: #4a5568;
    }
    .footer {
      text-align: center;
      padding: 30px;
      color: #718096;
      font-size: 14px;
    }
    .empty {
      color: #a0aec0;
      font-style: italic;
    }
  </style>
</head>
<body>
  <div class="report-header">
    <h1>投诉分析报告</h1>
    <div class="timestamp">生成时间: ${metadata?.timestamp || new Date().toISOString()}</div>
  </div>

  ${report}

  <div class="footer">
    生成工具: 患者投诉信号增强器 | 生成时间: ${metadata?.timestamp || new Date().toISOString()}
  </div>
</body>
</html>`;
}

/**
 * 生成 HTML 报告
 * @param {Object} reportData - 报告数据，包含 complaint 和 analysis
 * @returns {string} HTML 格式字符串
 */
function generateHTMLReport(reportData) {
  let report = '';

  // 原始投诉
  if (reportData.complaint) {
    report += '<div class="section">';
    report += '<h2>原始投诉</h2>';
    report += `<div class="complaint-content">${reportData.complaint.content || ''}</div>`;
    report += '</div>';
  }

  // 分析结果
  if (reportData.analysis) {
    const analysis = reportData.analysis;

    // 真实意图
    if (analysis.realIntent) {
      report += '<div class="section">';
      report += '<h3>真实意图</h3>';
      report += `<p>${analysis.realIntent}</p>`;
      report += '</div>';
    }

    // 服务触点
    if (Array.isArray(analysis.serviceTouchpoints) && analysis.serviceTouchpoints.length > 0) {
      report += '<div class="section">';
      report += '<h3>服务触点</h3>';
      report += '<ul>';
      analysis.serviceTouchpoints.forEach(point => {
        report += `<li>${point}</li>`;
      });
      report += '</ul>';
      report += '</div>';
    }

    // 问题类型
    if (analysis.problemType) {
      report += '<div class="section">';
      report += '<h3>问题类型</h3>';
      if (analysis.problemType.primary) {
        report += `<span class="tag tag-primary">${analysis.problemType.primary}</span>`;
      }
      if (Array.isArray(analysis.problemType.secondary)) {
        analysis.problemType.secondary.forEach(type => {
          report += `<span class="tag tag-secondary">${type}</span>`;
        });
      }
      report += '</div>';
    }

    // 改进项
    if (Array.isArray(analysis.actionableItems) && analysis.actionableItems.length > 0) {
      report += '<div class="section">';
      report += '<h3>可执行改进项</h3>';
      analysis.actionableItems.forEach((item, index) => {
        const priorityClass = item.priority?.toLowerCase() === '高' ? 'high' : (item.priority?.toLowerCase() === '低' ? 'low' : 'medium');
        report += `<div class="actionable-item ${priorityClass}">`;
        report += `<strong>${index + 1}. [${item.priority || '中'}] ${item.item || ''}</strong>`;
        if (item.reason) {
          report += `<p style="color:#718096; margin-top:5px;">${item.reason}</p>`;
        }
        report += '</div>';
      });
      report += '</div>';
    }

    // 评分
    const score = analysis.impactScore || 5;
    report += '<div class="section">';
    report += '<h3>优先级评分</h3>';
    report += `<div class="priority-score">${score}/10</div>`;
    report += '<div class="priority-label">优先级评分</div>';

    if (analysis.metadata) {
      report += '<div class="metadata-grid">';
      report += '<div class="metadata-item">';
      report += '<div class="label">情绪倾向</div>';
      report += `<div class="value">${analysis.metadata.sentiment || '未知'}</div>`;
      report += '</div>';
      report += '<div class="metadata-item">';
      report += '<div class="label">紧急程度</div>';
      report += `<div class="value">${analysis.metadata.urgency || '未知'}</div>`;
      report += '</div>';
      report += '</div>';
    }
    report += '</div>';
  }

  if (!report) {
    report = '<div class="section"><p class="empty">无可用数据</p></div>';
  }

  const metadata = {
    timestamp: new Date().toISOString(),
  };

  return generateHTMLTemplate({ report, metadata });
}

/**
 * 生成 PDF 报告
 * @param {Object} reportData - 报告数据，包含 complaint 和 analysis
 * @param {Object} options - 选项
 * @returns {Promise<string>} PDF 文件路径
 */
async function generatePDFReport(reportData, options = {}) {
  const { outputPath, format = 'A4' } = options;

  // 生成 HTML
  const html = generateHTMLReport(reportData);

  // 创建临时 HTML 文件
  const tempDir = 'tmp';
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  const tempHtmlPath = path.join(tempDir, `report_${Date.now()}.html`);

  try {
    fs.writeFileSync(tempHtmlPath, html, 'utf-8');

    // 懒加载 puppeteer
    const puppeteerModule = await loadPuppeteer();
    const browser = await puppeteerModule.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 800, height: 600 });
    // 使用 fileURLToPath 兼容 Windows 路径
    const fileUrl = 'file://' + path.resolve(tempHtmlPath).replace(/\\/g, '/');
    await page.goto(fileUrl, { waitUntil: 'networkidle0' });

    // 生成 PDF
    const pdfBuffer = await page.pdf({
      format,
      printBackground: true,
      margin: {
        top: '40px',
        right: '40px',
        bottom: '40px',
        left: '40px',
      },
    });

    await browser.close();

    // 确定输出路径
    let filePath = outputPath;
    if (!filePath) {
      const outputDir = 'output';
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      filePath = path.join(outputDir, `report_${Date.now()}.pdf`);
    }

    // 确保目录存在
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // 写入 PDF 文件
    fs.writeFileSync(filePath, pdfBuffer);

    return filePath;
  } catch (error) {
    // 清理临时文件
    if (fs.existsSync(tempHtmlPath)) {
      fs.unlinkSync(tempHtmlPath);
    }
    throw new Error(`生成 PDF 失败: ${error.message}`, { cause: error });
  }
}

/**
 * 默认报告配置
 */
const defaultConfig = {
  theme: 'default',
  includeTimestamp: true,
  includeComplaintId: true,
  markdownFormat: 'github',
};

/**
 * 报告模板配置
 */
const templates = {
  default: {
    single: {
      header: '=== 投诉分析报告 ===\n',
      footer: '\n---\n',
    },
    summary: {
      header: '=== 投诉分析汇总报告 ===\n',
      footer: '\n---\n',
    },
  },
};

/**
 * 设置报告配置
 * @param {Object} config - 配置对象
 */
function setConfig(config) {
  Object.assign(defaultConfig, config);
}

/**
 * 加载报告配置文件
 * @param {string} configPath - 配置文件路径
 */
function loadReportConfig(configPath) {
  try {
    const content = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(content);
    setConfig(config);
  } catch (error) {
    console.error('加载报告配置失败:', error.message);
  }
}

/**
 * 获取当前时间戳
 * @returns {string} 时间戳字符串
 */
function getTimestamp() {
  return new Date().toISOString();
}

/**
 * 生成单条投诉报告对象（用于程序处理）
 * @param {Object} complaint - 投诉数据
 * @param {Object} analysis - 分析结果
 * @returns {Object} 报告对象
 */
function createSingleReportObject(complaint, analysis) {
  const timestamp = getTimestamp();

  return {
    id: complaint.id,
    content: complaint.content || '',
    timestamp: timestamp,
    realIntent: analysis.realIntent || '',
    serviceTouchpoints: Array.isArray(analysis.serviceTouchpoints) ? analysis.serviceTouchpoints : [],
    problemType: analysis.problemType || { primary: '未知', secondary: [] },
    actionableItems: Array.isArray(analysis.actionableItems) ? analysis.actionableItems : [],
    impactScore: analysis.impactScore || 5,
    sentiment: analysis.metadata?.sentiment || '中性',
    urgency: analysis.metadata?.urgency || '中',
    keywords: Array.isArray(analysis.metadata?.keywords) ? analysis.metadata.keywords : [],
  };
}

/**
 * 生成单条投诉报告字符串（用于显示/输出）
 * @param {Object} complaint - 投诉数据
 * @param {Object} analysis - 分析结果
 * @returns {string} 报告内容
 */
function generateSingleReport(complaint, analysis) {
  const timestamp = getTimestamp();
  const reportObj = createSingleReportObject(complaint, analysis);

  let report = '=== 投诉分析报告 ===\n\n';

  if (defaultConfig.includeTimestamp) {
    report += `报告生成时间: ${timestamp}\n\n`;
  }

  if (defaultConfig.includeComplaintId && complaint.id) {
    report += `投诉ID: ${complaint.id}\n\n`;
  }

  // 原始投诉内容
  report += '【原始投诉】\n';
  report += `${complaint.content || ''}\n\n`;

  // 提取的字段
  report += '【真实意图】\n';
  report += `${analysis.realIntent || ''}\n\n`;

  report += '【服务触点】\n';
  if (Array.isArray(analysis.serviceTouchpoints) && analysis.serviceTouchpoints.length > 0) {
    analysis.serviceTouchpoints.forEach(point => {
      report += `- ${point}\n`;
    });
  } else {
    report += '无\n';
  }
  report += '\n';

  report += '【问题分类】\n';
  if (analysis.problemType) {
    report += `主要类型: ${analysis.problemType.primary || '未知'}\n`;
    if (
      Array.isArray(analysis.problemType.secondary) &&
      analysis.problemType.secondary.length > 0
    ) {
      report += `次要类型: ${analysis.problemType.secondary.join(', ')}\n`;
    }
  }
  report += '\n';

  report += '【可执行改进项】\n';
  if (Array.isArray(analysis.actionableItems) && analysis.actionableItems.length > 0) {
    analysis.actionableItems.forEach((item, index) => {
      report += `${index + 1}. [${item.priority || '中'}] ${item.item || ''}\n`;
      if (item.reason) {
        report += `   说明: ${item.reason}\n`;
      }
    });
  } else {
    report += '无改进建议\n';
  }
  report += '\n';

  report += '【优先级评分】\n';
  const score = analysis.impactScore || 5;
  report += `优先级: ${score}/10\n`;
  if (analysis.metadata) {
    report += `情绪倾向: ${analysis.metadata.sentiment || '未知'}\n`;
    report += `紧急程度: ${analysis.metadata.urgency || '未知'}\n`;
  }
  report += '\n';

  if (Array.isArray(analysis.keywords) && analysis.keywords.length > 0) {
    report += '【关键词】\n';
    report += `${analysis.keywords.join(', ')}\n\n`;
  }

  report += '---\n';
  report += `生成时间: ${timestamp}\n`;

  return report;
}

/**
 * 生成汇总报告
 * @param {Array} complaints - 投诉数据数组
 * @param {Array} analyses - 分析结果数组
 * @returns {string} 汇总报告内容
 */
function generateSummary(complaints, analyses) {
  if (complaints.length !== analyses.length) {
    throw new Error('投诉数据和分析结果数量不匹配');
  }

  const timestamp = getTimestamp();

  let report = '=== 投诉分析汇总报告 ===\n\n';
  report += `报告生成时间: ${timestamp}\n`;
  report += `投诉总数: ${complaints.length}\n\n`;

  // 统计信息
  const statistics = calculateStatistics(analyses);
  report += '【统计摘要】\n';
  report += `平均优先级评分: ${statistics.avgScore}/10\n`;
  report += '问题类型分布:\n';

  if (statistics.typeDistribution) {
    Object.entries(statistics.typeDistribution).forEach(([type, count]) => {
      report += `- ${type}: ${count} 条\n`;
    });
  }
  report += '\n';

  // 详细报告
  report += '【详细报告】\n\n';
  complaints.forEach((complaint, index) => {
    report += `\n--- 投诉 ${index + 1} ---\n`;
    report += `ID: ${complaint.id || index + 1}\n`;
    report += `内容: ${complaint.content.substring(0, 50)}${complaint.content.length > 50 ? '...' : ''}\n`;
    report += `优先级: ${analyses[index].impactScore || 5}/10\n`;
  });

  report += '\n---\n';
  report += `报告生成时间: ${timestamp}\n`;

  return report;
}

/**
 * 格式化为 Markdown
 * @param {Object} reportData - 报告数据
 * @returns {string} Markdown 格式字符串
 */
function formatMarkdown(reportData) {
  let md = '# 投诉分析报告\n\n';

  if (reportData.metadata?.timestamp) {
    md += `**生成时间**: ${reportData.metadata.timestamp}\n\n`;
  }

  // 原始投诉
  if (reportData.complaint) {
    md += '## 原始投诉\n\n';
    md += `> ${reportData.complaint.content}\n\n`;
  }

  // 分析结果
  if (reportData.analysis) {
    const analysis = reportData.analysis;

    md += '## 分析结果\n\n';

    // 真实意图
    if (analysis.realIntent) {
      md += '### 真实意图\n\n';
      md += `${analysis.realIntent}\n\n`;
    }

    // 服务触点
    if (Array.isArray(analysis.serviceTouchpoints) && analysis.serviceTouchpoints.length > 0) {
      md += '### 服务触点\n\n';
      analysis.serviceTouchpoints.forEach(point => {
        md += `- ${point}\n`;
      });
      md += '\n';
    }

    // 问题类型
    if (analysis.problemType) {
      md += '### 问题类型\n\n';
      md += `- **主要类型**: ${analysis.problemType.primary || '未知'}\n`;
      if (Array.isArray(analysis.problemType.secondary)) {
        md += `- **次要类型**: ${analysis.problemType.secondary.join(', ')}\n`;
      }
      md += '\n';
    }

    // 改进项
    if (Array.isArray(analysis.actionableItems) && analysis.actionableItems.length > 0) {
      md += '### 可执行改进项\n\n';
      analysis.actionableItems.forEach((item, index) => {
        md += `${index + 1}. [${item.priority || '中'}] ${item.item || ''}\n`;
        if (item.reason) {
          md += `   > ${item.reason}\n`;
        }
      });
      md += '\n';
    }

    // 评分
    const score = analysis.impactScore || 5;
    md += '### 优先级评分\n\n';
    md += `**得分**: ${score}/10\n\n`;
    md += '| 维度 | 评价 |\n';
    md += '|------|------|\n';
    md += `| 情绪倾向 | ${analysis.metadata?.sentiment || '未知'} |\n`;
    md += `| 紧急程度 | ${analysis.metadata?.urgency || '未知'} |\n`;
    md += '\n';
  }

  return md;
}

/**
 * 格式化为 JSON
 * @param {Object} reportData - 报告数据
 * @returns {string} JSON 格式字符串
 */
function formatJSON(reportData) {
  return JSON.stringify(reportData, null, 2);
}

/**
 * 输出报告到文件
 * @param {string} content - 报告内容
 * @param {string} outputPath - 输出文件路径
 * @param {string} format - 输出格式 (markdown/json)
 * @returns {boolean} 是否成功
 */
function outputToFile(content, outputPath, format = 'markdown') {
  try {
    // 确保目录存在
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(outputPath, content, 'utf-8');
    console.log(`报告已保存到: ${outputPath}`);
    return true;
  } catch (error) {
    console.error(`保存报告失败: ${error.message}`);
    return false;
  }
}

/**
 * 输出报告到屏幕
 * @param {string} content - 报告内容
 */
function outputToScreen(content) {
  console.log('\n' + content + '\n');
}

/**
 * 计算分析统计
 * @param {Array} analyses - 分析结果数组
 * @returns {Object} 统计数据
 */
function calculateStatistics(analyses) {
  if (!Array.isArray(analyses) || analyses.length === 0) {
    return { avgScore: 0, typeDistribution: {}, itemCount: 0 };
  }

  let totalScore = 0;
  const typeDistribution = {};
  let totalItems = 0;

  analyses.forEach(analysis => {
    const score = analysis.impactScore || 5;
    totalScore += score;
    totalItems += (analysis.actionableItems || []).length;

    const type = analysis.problemType?.primary || '未知';
    typeDistribution[type] = (typeDistribution[type] || 0) + 1;
  });

  return {
    avgScore: (totalScore / analyses.length).toFixed(1),
    typeDistribution,
    itemCount: totalItems,
  };
}

/**
 * 生成分类统计报告
 * @param {Object} statistics - 统计数据
 * @returns {string} 格式化的统计报告
 */
function formatStatisticsReport(statistics) {
  let report = '\n=== 问题分类统计 ===\n\n';
  report += `投诉总数: ${statistics.typeCount || 0}\n`;
  report += `平均优先级评分: ${statistics.avgScore}/10\n`;
  report += `平均改进项数量: ${(statistics.itemCount / (statistics.typeCount || 1)).toFixed(1)}\n\n`;

  report += '【问题类型分布】\n';
  if (statistics.typeDistribution) {
    // 按数量排序
    const sorted = Object.entries(statistics.typeDistribution).sort((a, b) => b[1] - a[1]);

    sorted.forEach(([type, count]) => {
      const bar = '='.repeat(Math.min(count, 20));
      report += `${type}: ${count} ${bar}\n`;
    });
  }

  return report;
}

/**
 * 创建报告模板文件
 * @param {string} templatePath - 模板文件路径
 */
function createReportTemplate(templatePath) {
  const template = {
    theme: 'default',
    includeTimestamp: true,
    includeComplaintId: true,
    header: '=== 投诉分析报告 ===\n\n',
    footer: '\n---\n',
    fields: {
      complaint: true,
      intent: true,
      touchpoints: true,
      problemType: true,
      actionableItems: true,
      metadata: true,
    },
  };

  fs.writeFileSync(templatePath, JSON.stringify(template, null, 2), 'utf-8');
}

/**
 * 生成带 header/footer 的报告
 * @param {string} content - 报告内容
 * @param {Object} options - 选项
 * @returns {string} 带 header/footer 的报告
 */
function formatWithHeaderFooter(content, options = {}) {
  const { header, footer } = options;

  let result = '';
  if (header) {
    result += header + '\n\n';
  }

  result += content;

  if (footer) {
    result += '\n\n' + footer;
  }

  return result;
}

/**
 * 生成带时间戳的 header
 * @returns {string} Header 字符串
 */
function generateTimestampHeader() {
  return `报告生成时间: ${getTimestamp()}`;
}

/**
 * 生成项目信息 footer
 * @returns {string} Footer 字符串
 */
function generateProjectFooter() {
  return `生成工具: 患者投诉信号增强器\n生成时间: ${getTimestamp()}\n版本: 1.0.0`;
}

export {
  generateHTMLReport,
  generatePDFReport,
};

export default {
  createSingleReportObject,
  generateSingleReport,
  generateSummary,
  formatMarkdown,
  formatJSON,
  outputToFile,
  outputToScreen,
  calculateStatistics,
  formatStatisticsReport,
  setConfig,
  loadReportConfig,
  createReportTemplate,
  formatWithHeaderFooter,
  generateTimestampHeader,
  generateProjectFooter,
  defaultConfig,
  templates,
};
