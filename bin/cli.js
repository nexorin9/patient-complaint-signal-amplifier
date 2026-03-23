#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import path from 'path';
import fs from 'fs';
import inquirer from 'inquirer';
import { fileURLToPath } from 'url';

// 加载模块（动态导入以支持ESM）
import loader from '../lib/loader.js';
import anonymizer from '../lib/anonymizer.js';
import analyzer from '../lib/analyzer.js';
import transformer from '../lib/transformer.js';
import reporter, { generateHTMLReport, generatePDFReport } from '../lib/reporter.js';
import { mergeConfig, loadConfig } from '../config/loader.js';
import performance from '../lib/performance.js';

const program = new Command();

// __dirname 兼容 ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 版本信息
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf-8'));
program
  .name('complaint-amplifier')
  .description('患者投诉信号增强器 - 用 LLM 从患者投诉文本自动提取原始意图')
  .version(pkg.version);

// 加载环境变量
import('dotenv').then(({ config }) => config());

// 加载配置文件
async function loadConfiguration(configPath) {
  const userConfig = await loadConfig(configPath);
  const mergedConfig = mergeConfig(userConfig);
  return mergedConfig;
}

// 全局配置（初始化）
const globalConfig = {
  apiKey: process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY,
  model: process.env.LLM_MODEL || 'claude-3-5-sonnet-20241022',
  temperature: parseFloat(process.env.LLM_TEMPERATURE) || 0.3,
  maxTokens: parseInt(process.env.LLM_MAX_TOKENS) || 2048,
};

// 配置管理对象
const configManager = {
  config: globalConfig,
  load: async (configPath) => {
    const merged = await loadConfiguration(configPath);
    configManager.config = merged;
    // 更新全局配置引用
    globalConfig.apiKey = merged.api.apiKey;
    globalConfig.model = merged.llm.model;
    globalConfig.temperature = merged.llm.temperature;
    globalConfig.maxTokens = merged.llm.maxTokens;
    return merged;
  },
};

// 参数定义
program
  .option('-i, --input <path>', '输入文件路径（CSV/Excel）')
  .option('-o, --output <path>', '输出文件路径')
  .option('-f, --format <type>', '输入格式：csv/excel/api', 'csv')
  .option('--output-format <type>', '输出格式：markdown/json/html/pdf', 'markdown')
  .option('-p, --interactive', '交互式输入模式')
  .option('--stats', '输出分类统计信息')
  .option('--debug', '启用调试模式，输出详细日志')
  .option('--config <path>', '配置文件路径')
  .option('--model <name>', 'LLM 模型名称')
  .option('--temperature <number>', 'LLM temperature', parseFloat)
  .option('--max-tokens <number>', 'LLM max tokens', parseInt)
  .option('--no-anonymize', '禁用数据脱敏')
  .option('--concurrency <number>', '并发数', parseInt)
  .option('--cache', '启用缓存')
  .option('--performance-test', '运行性能测试');

// 错误处理
function handleError(error) {
  const errorMsg = chalk.red(`错误: ${error.message}`);
  console.error(errorMsg);

  if (process.argv.includes('--debug')) {
    console.error(chalk.yellow('调试信息:'));
    console.error(error.stack);
  } else {
    console.error(chalk.yellow('提示: 使用 --debug 参数查看详细错误信息'));
  }

  process.exit(1);
}

// 日志输出
function log(message, level = 'info') {
  const timestamp = new Date().toISOString();
  switch (level) {
    case 'success':
      console.log(chalk.green(`[INFO] ${timestamp} - ${message}`));
      break;
    case 'error':
      console.error(chalk.red(`[ERROR] ${timestamp} - ${message}`));
      break;
    case 'warn':
      console.warn(chalk.yellow(`[WARN] ${timestamp} - ${message}`));
      break;
    case 'debug':
      if (process.argv.includes('--debug')) {
        console.log(chalk.blue(`[DEBUG] ${timestamp} - ${message}`));
      }
      break;
    default:
      console.log(`[INFO] ${timestamp} - ${message}`);
  }
}

// 进度条
function progressBar(current, total, width = 30) {
  const percent = ((current / total) * 100).toFixed(1);
  const filled = Math.round((current / total) * width);
  const bar = '\u2588'.repeat(filled) + '\u2591'.repeat(width - filled);
  return ` ${bar} ${percent}% (${current}/${total})`;
}

// 初始化 LLM
async function initLLM() {
  if (!globalConfig.apiKey) {
    throw new Error('未配置 API Key，请设置 ANTHROPIC_API_KEY 或 OPENAI_API_KEY 环境变量，或使用配置文件');
  }

  log('初始化 LLM 客户端...');
  analyzer.initLLM(globalConfig.apiKey, {
    model: globalConfig.model,
    temperature: globalConfig.temperature,
    maxTokens: globalConfig.maxTokens,
  });
  log('LLM 客户端初始化完成', 'success');
}

// 显示当前配置
function showCurrentConfig() {
  console.log(chalk.cyan('\n=== 当前配置 ===\n'));
  console.log('LLM 配置:');
  console.log(`  Provider: ${globalConfig.provider || 'anthropic'}`);
  console.log(`  Model: ${globalConfig.model}`);
  console.log(`  Temperature: ${globalConfig.temperature}`);
  console.log(`  Max Tokens: ${globalConfig.maxTokens}`);
  console.log(`\nAPI Key: ${globalConfig.apiKey ? '已配置' : '未配置'}`);

  if (configManager.config) {
    console.log('\n服务配置:');
    console.log(`  Concurrency: ${configManager.config.service?.concurrency || 3}`);
    console.log(`  Max Retries: ${configManager.config.service?.maxRetries || 2}`);
    console.log('\n处理配置:');
    console.log(`  Anonymize: ${configManager.config.processing?.anonymize !== false}`);
    console.log(`  Batch Size: ${configManager.config.processing?.batchSize || 10}`);
  }
}

// 创建 config 子命令
function createConfigCommand() {
  program
    .command('config')
    .description('查看或管理配置')
    .option('--show', '显示当前配置')
    .option('--generate <path>', '生成配置文件示例')
    .option('--info', '显示配置信息')
    .action(async cmd => {
      if (cmd.show) {
        showCurrentConfig();
      } else if (cmd.generate) {
        // 实现配置文件生成
        const { getConfigTemplate, saveConfig } = await import('../config/loader.js');
        const template = getConfigTemplate();
        const success = saveConfig(template, cmd.generate);
        if (success) {
          log(`配置文件示例已生成到: ${cmd.generate}`, 'success');
        } else {
          log('生成配置文件失败', 'error');
        }
      } else if (cmd.info) {
        console.log(chalk.cyan('\n=== 配置信息 ===\n'));
        console.log('配置文件 locations:');
        console.log('  默认配置: config/default.js');
        console.log('  提示词配置: config/prompt.js');
        console.log('  配置加载器: config/loader.js');
        console.log('\n环境变量:');
        console.log('  LLM_PROVIDER, LLM_MODEL, LLM_TEMPERATURE, LLM_MAX_TOKENS');
        console.log('  ANTHROPIC_API_KEY, OPENAI_API_KEY');
        console.log('  CONCURRENCY, MAX_RETRIES, REQUEST_TIMEOUT');
        console.log('  ANONYMIZE, BATCH_SIZE, ENABLE_CACHE');
        console.log('  OUTPUT_FORMAT, INCLUDE_STATS, INCLUDE_RAW');
        console.log('\nCLI 参数:');
        console.log('  --output-format <type>  输出格式：markdown/json/html/pdf');
      } else {
        showCurrentConfig();
      }
    });
}

// 创建 config 子命令
createConfigCommand();

// 加载数据
async function loadData(input, format) {
  log(`正在加载数据: ${input} (格式: ${format})`);
  const data = await loader.loadData({ input, format });
  log(`成功加载 ${data.length} 条投诉数据`, 'success');
  return data;
}

// 脱敏数据
function anonymizeData(data, anonymize = true) {
  if (!anonymize) {
    log('跳过数据脱敏');
    return data;
  }

  log('正在脱敏数据...');
  const anonymized = anonymizer.anonymizeBatch(data);
  log('数据脱敏完成', 'success');
  return anonymized;
}

// 分析数据
async function analyzeData(data, options = {}) {
  const { concurrency = 3, useCache = true } = options;
  log(`正在分析 ${data.length} 条投诉 (并发: ${concurrency})...`);

  // 使用性能优化模块的并行批量分析
  const analyses = await performance.concurrentBatch(analyzer, data, {
    concurrency,
    useCache,
  });

  log('分析完成', 'success');
  return analyses;
}

// 转换数据
function transformData(analyses) {
  log('正在转换分析结果...');
  const transformed = analyses.map(analysis => {
    const intent = transformer.extractIntent(analysis);
    const touchpoints = transformer.extractTouchpoints(analysis);
    const items = transformer.extractActionableItems(analysis);
    const score = transformer.generateImpactScore(analysis);

    return {
      ...analysis,
      realIntent: intent,
      serviceTouchpoints: touchpoints,
      actionableItems: items,
      impactScore: score,
    };
  });

  log('结果转换完成', 'success');
  return transformed;
}

// 生成报告
function generateReport(complaints, analyses) {
  log('正在生成报告...');
  const summary = reporter.generateSummary(complaints, analyses);
  log('报告生成完成', 'success');
  return summary;
}

// 输出报告
async function outputReport(report, outputPath, outputFormat = 'markdown') {
  if (outputFormat === 'html') {
    // 生成 HTML 报告
    const html = generateHTMLReport(report);
    if (outputPath) {
      // 如果指定了路径，根据扩展名决定是否添加 .html
      const finalPath = outputPath.endsWith('.html') ? outputPath : outputPath + '.html';
      reporter.outputToFile(html, finalPath);
      log(`HTML 报告已保存到: ${finalPath}`, 'success');
    } else {
      reporter.outputToScreen(html); // 在终端显示简短版本
      console.log(chalk.cyan('\n[HTML 报告已生成，使用 --output 指定文件路径查看]'));
    }
  } else if (outputFormat === 'pdf') {
    // 生成 PDF 报告
    try {
      const pdfPath = await generatePDFReport(report, { outputPath });
      log(`PDF 报告已保存到: ${pdfPath}`, 'success');
    } catch (error) {
      log(`PDF 生成失败: ${error.message}`, 'error');
    }
  } else if (outputFormat === 'json') {
    // JSON 格式
    const json = reporter.formatJSON(report);
    if (outputPath) {
      const finalPath = outputPath.endsWith('.json') ? outputPath : outputPath + '.json';
      reporter.outputToFile(json, finalPath);
      log(`JSON 报告已保存到: ${finalPath}`, 'success');
    } else {
      reporter.outputToScreen(json);
    }
  } else {
    // 默认 Markdown 格式
    if (outputPath) {
      const success = reporter.outputToFile(report, outputPath);
      if (success) {
        log(`报告已保存到: ${outputPath}`, 'success');
      }
    } else {
      reporter.outputToScreen(report);
    }
  }
}

// 显示统计信息
function showStatistics(analyses) {
  log('正在计算统计信息...');
  const stats = transformer.calculateStatistics(analyses);
  const categoryReport = transformer.generateCategoryReport(analyses);

  console.log('\n' + chalk.cyan('=== 分类统计 ==='));
  console.log(`\n总投诉数: ${stats.total}`);
  console.log(`平均优先级评分: ${stats.avgScore}/10`);

  console.log('\n问题类型分布:');
  Object.entries(stats.typeDistribution).forEach(([type, count]) => {
    console.log(`  ${type}: ${count} 条`);
  });

  console.log('\n问题类型详细报告:');
  Object.entries(categoryReport.categories).forEach(([type, data]) => {
    console.log(`\n[${type}]`);
    console.log(`  数量: ${data.count}`);
    console.log(`  平均评分: ${data.avgScore}/10`);
    console.log(`  改进项数量: ${data.items.length}`);
  });
}

// 交互式输入
async function interactiveInput() {
  log('进入交互式模式...');

  while (true) {
    const answer = await inquirer.prompt({
      type: 'input',
      name: 'complaint',
      message: '请输入投诉内容 (输入 QUIT 退出):',
      validate: input => input.trim().length > 0 || '投诉内容不能为空',
    });

    if (answer.complaint.toUpperCase() === 'QUIT') {
      log('退出交互式模式');
      break;
    }

    // 处理单条投诉
    await processSingleComplaint(answer.complaint);
  }
}

// 处理单条投诉
async function processSingleComplaint(content) {
  try {
    console.log('\n' + chalk.cyan('正在分析投诉...'));
    const anonymized = anonymizer.anonymizeAll(content);

    // 初始化 LLM（如果尚未初始化）
    if (!analyzer.client) {
      await initLLM();
    }

    const analysis = await analyzer.analyzeComplaint(anonymized);
    const intent = transformer.extractIntent(analysis);
    const items = transformer.extractActionableItems(analysis);

    // 格式化输出
    console.log('\n' + chalk.green('分析结果:'));
    console.log(`\n真实意图: ${intent}`);
    console.log('\n改进项:');
    items.forEach((item, index) => {
      console.log(`  ${index + 1}. [${item.priority}] ${item.item}`);
    });

    console.log('\n' + chalk.gray('---'));
  } catch (error) {
    log(`分析失败: ${error.message}`, 'error');
  }
}

// 性能测试函数
async function runPerformanceTest(concurrency) {
  log('运行性能测试...', 'success');
  log(`并发数: ${concurrency}`, 'info');

  // 检查 API Key
  if (!globalConfig.apiKey) {
    log('未配置 API Key，性能测试需要真实的 LLM API', 'error');
    log('请设置 ANTHROPIC_API_KEY 或 OPENAI_API_KEY 环境变量', 'warn');
    process.exit(1);
  }

  // 初始化 LLM
  try {
    await initLLM();
  } catch (error) {
    log(`LLM 初始化失败: ${error.message}`, 'error');
    process.exit(1);
  }

  // 加载测试数据
  const testDataPath = path.resolve(__dirname, '..', 'data', 'complaint_sample.csv');
  // eslint-disable-next-line no-useless-assignment
  let testComplaints = []; // Used for testing purposes

  try {
    const data = await loader.loadData({ input: testDataPath, format: 'csv' });
    testComplaints = data.slice(0, 20); // 使用前20条作为测试
    log(`加载了 ${testComplaints.length} 条测试数据`, 'success');
  } catch (error) {
    log(`无法加载测试数据: ${error.message}`, 'warn');
    log('创建模拟测试数据...', 'warn');
    testComplaints = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      content: `患者投诉第 ${i + 1} 条：挂号排队时间太长，等待就医时间过长`,
      timestamp: new Date().toISOString(),
      source: '电话',
    }));
  }

  // 运行性能测试
  console.log('\n' + chalk.cyan('=== 性能测试 ===\n'));

  const report = await performance.performanceTest(analyzer, testComplaints, { concurrency });

  // 显示测试结果
  console.log('\n' + chalk.green('=== 性能测试结果 ===\n'));
  console.log(`测试时间: ${report.timestamp}`);
  console.log(`投诉总数: ${report.totalComplaints}`);
  console.log('\n各测试项:');

  report.tests.forEach(test => {
    console.log(`\n  [${test.name}]`);
    console.log(`    耗时: ${test.duration} 秒`);
    console.log(`    处理数量: ${test.complaintsProcessed}`);
    console.log(`    吞吐量: ${test.throughput} 条/秒`);
    if (test.concurrency) {
      console.log(`    并发数: ${test.concurrency}`);
    }
    if (test.chunkSize) {
      console.log(`    分块大小: ${test.chunkSize}`);
    }
  });

  console.log('\n=== 摘要 ===');
  console.log(`最快: ${report.summary.fastest}`);
  console.log(`最慢: ${report.summary.slowest}`);
  console.log(`平均吞吐量: ${report.summary.avgThroughput} 条/秒`);

  log('性能测试完成', 'success');
}

// 主流程
async function main() {
  const options = program.opts();

  log('患者投诉信号增强器启动');
  log(`参数: ${JSON.stringify(options, null, 2)}`);

  // 加载配置文件（如果有指定）
  if (options.config) {
    log(`正在加载配置文件: ${options.config}`);
    try {
      await configManager.load(options.config);
      log('配置文件加载成功', 'success');
    } catch (error) {
      log(`配置文件加载失败: ${error.message}`, 'error');
    }
  }

  // 检查 API Key
  if (!globalConfig.apiKey) {
    log('未配置 API Key，尝试使用模拟模式', 'warn');
  }

  // 交互式模式
  if (options.interactive) {
    await interactiveInput();
    return;
  }

  // --config 参数显示配置
  if (options.config && !options.input && !options.interactive && !options.performanceTest) {
    showCurrentConfig();
    return;
  }

  // 性能测试模式
  if (options.performanceTest) {
    await runPerformanceTest(options.concurrency || 3);
    return;
  }

  // 处理文件输入
  if (options.input) {
    try {
      const startTime = process.hrtime.bigint();

      // 初始化 LLM
      if (globalConfig.apiKey) {
        await initLLM();
      }

      // 加载数据
      const data = await loadData(options.input, options.format);

      // 脱敏数据（用于保护隐私）
      const anonymizedData = anonymizeData(data, options.anonymize !== false);

      // 分析数据（使用并发和缓存）
      // 注意：分析使用脱敏后的内容，但保留原始数据用于报告
      const analyses = await analyzeData(anonymizedData, {
        concurrency: options.concurrency || 3,
        useCache: options.cache ?? true,
      });

      // 转换数据
      const transformed = transformData(analyses);

      // 生成报告时使用原始数据，确保报告内容真实
      const report = generateReport(data, transformed);

      // 显示统计信息（如果启用）
      if (options.stats) {
        showStatistics(transformed);
      }

      // 输出报告
      await outputReport(report, options.output, options.outputFormat);

      // 显示耗时
      const endTime = process.hrtime.bigint();
      const duration = (Number(endTime - startTime) / 1e9).toFixed(2);
      log(`处理完成，总耗时: ${duration} 秒`, 'success');

    } catch (error) {
      handleError(error);
    }
    return;
  }

  // 无参数，显示帮助
  console.log(chalk.cyan('\n=== 患者投诉信号增强器 ===\n'));
  console.log('使用方法:');
  console.log('  输入文件:  npx cli.js -i data.csv -f csv -o result.md');
  console.log('  交互模式:  npx cli.js --interactive');
  console.log('  查看帮助:  npx cli.js --help');
  console.log('\n详细文档请参考 README.md\n');
}

// 命令定义
program
  .command('analyze')
  .description('分析投诉数据')
  .argument('[input]', '输入文件路径')
  .argument('[output]', '输出文件路径')
  .option('-f, --format <type>', '输入格式：csv/excel/api', 'csv')
  .option('--output-format <type>', '输出格式：markdown/json/html/pdf', 'markdown')
  .option('--stats', '输出分类统计信息')
  .option('--debug', '启用调试模式')
  .option('--concurrency <number>', '并发数', parseInt)
  .option('--cache', '启用缓存')
  .action(async (input, output, cmd) => {
    // commander v11 用 argument 和 option 差分方式获取参数
    const inputPath = input || cmd.inputPath || cmd.input || process.argv.find((a, i) => a === '-i' && process.argv[i + 1]) || process.argv.find((a, i) => a.startsWith('--input') && process.argv[i + 1]);
    const outputPath = output || cmd.outputPath || cmd.output || process.argv.find((a, i) => a === '-o' && process.argv[i + 1]) || process.argv.find((a, i) => a.startsWith('--output') && process.argv[i + 1]);

    log(`分析命令: ${inputPath}`);
    console.log(chalk.cyan('\n=== 开始分析 ===\n'));

    try {
      const startTime = process.hrtime.bigint();

      // 初始化 LLM
      if (globalConfig.apiKey) {
        await initLLM();
      }

      const data = await loadData(inputPath, cmd.format);
      const anonymizedData = anonymizeData(data, cmd.anonymize !== false);

      // 使用性能优化模块的并行批量分析
      const concurrency = cmd.concurrency || 3;
      const useCache = cmd.cache ?? true;
      log(`并发数: ${concurrency}, 缓存: ${useCache ? '启用' : '禁用'}`, 'info');

      // 使用 concurrentBatch 进行分析（使用脱敏后的内容保护隐私）
      const analyses = await performance.concurrentBatch(analyzer, anonymizedData, {
        concurrency,
        useCache,
      });

      const transformed = transformData(analyses);

      if (cmd.stats) {
        showStatistics(transformed);
      }

      // 生成报告时使用原始数据，确保报告内容真实
      const report = generateReport(data, transformed);
      await outputReport(report, outputPath || cmd.outputPath || cmd.output, cmd.outputFormat || 'markdown');

      const endTime = process.hrtime.bigint();
      const duration = (Number(endTime - startTime) / 1e9).toFixed(2);
      log(`分析完成，总耗时: ${duration} 秒`, 'success');

    } catch (error) {
      handleError(error);
    }
  });

// 解析命令行参数
program.parse(process.argv);

// 执行主函数
main().catch(handleError);
