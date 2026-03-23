/**
 * 数据脱敏模块
 * 自动识别并脱敏患者隐私信息
 */

import fs from 'fs';
import path from 'path';

/**
 * 脱敏配置
 * @type {Object}
 */
const config = {
  phoneMask: '[PHONE]',
  idCardMask: '[IDCARD]',
  nameMask: '[NAME]',
  addressMask: '[ADDRESS]',
  emailMask: '[EMAIL]',
  bankMask: '[BANK]',
};

/**
 * 配置文件路径
 * @type {string}
 */
let configPath = null;

/**
 * 设置脱敏配置
 * @param {Object} newConfig - 新的配置
 */
function setConfig(newConfig) {
  Object.assign(config, newConfig);
}

/**
 * 从配置文件加载配置
 * @param {string} filePath - 配置文件路径
 */
function loadConfig(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(content);
    setConfig(parsed);
    configPath = filePath;
  } catch (error) {
    console.error('加载配置文件失败:', error.message);
  }
}

/**
 * 保存配置到文件
 * @param {string} filePath - 配置文件路径
 */
function saveConfig(filePath) {
  fs.writeFileSync(filePath, JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * 识别并脱敏手机号
 * 匹配格式：11 位数字，以 1 开头
 * @param {string} text - 原始文本
 * @returns {string} 脱敏后的文本
 */
function anonymizePhone(text) {
  if (typeof text !== 'string') return text;

  // 电话号码正则：11 位数字，以 1 开头
  const phoneRegex = /1\d{10}/g;
  return text.replace(phoneRegex, config.phoneMask);
}

/**
 * 识别并脱敏身份证号
 * 匹配格式：18 位数字或 17 位数字 + X
 * @param {string} text - 原始文本
 * @returns {string} 脱敏后的文本
 */
function anonymizeIDCard(text) {
  if (typeof text !== 'string') return text;

  // 身份证号码正则（15 或 18 位）
  const idCardRegex =
    /\b[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}(\d|X|x)?\b/g;
  return text.replace(idCardRegex, config.idCardMask);
}

/**
 * 识别并脱敏姓名
 * 匹配格式：中文姓名（2-4 个汉字）或英文姓名
 * @param {string} text - 原始文本
 * @returns {string} 脱敏后的文本
 */
function anonymizeName(text) {
  if (typeof text !== 'string') return text;

  // 中文姓名：2-4 个汉字
  const chineseNameRegex = /[\u4e00-\u9fa5]{2,4}/g;

  // 姓名白名单（常见虚构姓名或可能误识别的词）
  const nameWhitelist = [
    '张三',
    '李四',
    '王五',
    '赵六',
    '小明',
    '小红',
    '小华',
    '春风',
    '秋月',
    '阳光',
    '蓝天',
    '大海',
    '高山',
    '流水',
    '患者',
    '病人',
    '来访者',
    '投诉人',
  ];

  // 医院相关词汇（不应被脱敏）
  const hospitalKeywords = [
    '医生',
    '护士',
    '医师',
    '医师',
    '药师',
    '技师',
    '护士',
    '主任',
    '院长',
    '院长',
    '门诊',
    '病房',
    '挂号',
    '收费',
    '药房',
    '检验',
    '放射',
    '急诊',
    '手术室',
    '病房',
  ];

  return text.replace(chineseNameRegex, match => {
    if (nameWhitelist.includes(match)) {
      return match; // 白名单中的词不脱敏
    }
    // 如果包含医院相关关键词，也不脱敏
    if (hospitalKeywords.some(keyword => match.includes(keyword))) {
      return match;
    }
    return config.nameMask;
  });
}

/**
 * 识别并脱敏地址
 * 匹配格式：包含省市区县的地址
 * @param {string} text - 原始文本
 * @returns {string} 脱敏后的文本
 */
function anonymizeAddress(text) {
  if (typeof text !== 'string') return text;

  // 地址正则：包含省/市/区/县/街道/路/号等关键词
  const addressRegex =
    /[\u4e00-\u9fa5]{2,6}(省|市|自治区|特别行政区|县|区|镇|村|街道|路|街|巷|号|栋|单元|室)?/g;

  // 地址白名单
  const addressWhitelist = [
    '医院',
    '门诊',
    '病房',
    '挂号',
    '缴费',
    '取药',
    '急诊',
    'ICU',
    '手术室',
    '病房',
    '检验科',
    '放射科',
  ];

  return text.replace(addressRegex, match => {
    if (addressWhitelist.some(word => match.includes(word))) {
      return match;
    }
    return config.addressMask;
  });
}

/**
 * 识别并脱敏邮箱
 * @param {string} text - 原始文本
 * @returns {string} 脱敏后的文本
 */
function anonymizeEmail(text) {
  if (typeof text !== 'string') return text;

  const emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  return text.replace(emailRegex, config.emailMask);
}

/**
 * 识别并脱敏银行卡号
 * @param {string} text - 原始文本
 * @returns {string} 脱敏后的文本
 */
function anonymizeBank(text) {
  if (typeof text !== 'string') return text;

  // 银行卡号（16-19 位数字）
  const bankRegex = /\b\d{16,19}\b/g;
  return text.replace(bankRegex, config.bankMask);
}

/**
 * 批量执行所有脱敏操作
 * @param {string} text - 原始文本
 * @returns {string} 完全脱敏后的文本
 */
function anonymizeAll(text) {
  if (typeof text !== 'string') return text;

  let result = text;

  result = anonymizePhone(result);
  result = anonymizeIDCard(result);
  result = anonymizeName(result);
  result = anonymizeAddress(result);
  result = anonymizeEmail(result);
  result = anonymizeBank(result);

  return result;
}

/**
 * 脱敏投诉数据对象
 * @param {Object} complaint - 投诉数据对象
 * @returns {Object} 脱敏后的投诉数据
 */
function anonymizeComplaint(complaint) {
  if (!complaint || typeof complaint !== 'object') return complaint;

  const anonymized = { ...complaint };

  // 脱敏 content 字段
  if (complaint.content) {
    anonymized.content = anonymizeAll(complaint.content);
  }

  // 脱敏其他文本字段
  const textFields = ['source', 'channel', 'note', 'summary'];
  textFields.forEach(field => {
    if (complaint[field]) {
      anonymized[field] = anonymizeAll(complaint[field]);
    }
  });

  return anonymized;
}

/**
 * 批量脱敏投诉数据数组
 * @param {Array} complaints - 投诉数据数组
 * @returns {Array} 脱敏后的投诉数据数组
 */
function anonymizeBatch(complaints) {
  if (!Array.isArray(complaints)) return [];

  return complaints.map(complaint => anonymizeComplaint(complaint));
}

/**
 * 获取脱敏统计信息
 * @param {string} text - 原始文本
 * @returns {Object} 脱敏统计信息
 */
function getAnonymizeStats(text) {
  if (typeof text !== 'string')
    return { phone: 0, idCard: 0, name: 0, address: 0, email: 0, bank: 0 };

  return {
    phone: (text.match(/1\d{10}/g) || []).length,
    idCard: (
      text.match(/[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}(\d|X|x)?/g) ||
      []
    ).length,
    name: (text.match(/[\u4e00-\u9fa5]{2,4}/g) || []).length,
    address: (
      text.match(
        /[\u4e00-\u9fa5]{2,6}(省|市|自治区|特别行政区|县|区|镇|村|街道|路|街|巷|号|栋|单元|室)?/g
      ) || []
    ).length,
    email: (text.match(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g) || []).length,
    bank: (text.match(/\b\d{16,19}\b/g) || []).length,
  };
}

/**
 * 创建配置文件示例
 * @param {string} filePath - 配置文件路径
 */
function createConfigTemplate(filePath) {
  const template = {
    phoneMask: '[PHONE]',
    idCardMask: '[IDCARD]',
    nameMask: '[NAME]',
    addressMask: '[ADDRESS]',
    emailMask: '[EMAIL]',
    bankMask: '[BANK]',
  };
  fs.writeFileSync(filePath, JSON.stringify(template, null, 2), 'utf-8');
}

export default {
  anonymizePhone,
  anonymizeIDCard,
  anonymizeName,
  anonymizeAddress,
  anonymizeEmail,
  anonymizeBank,
  anonymizeAll,
  anonymizeComplaint,
  anonymizeBatch,
  getAnonymizeStats,
  setConfig,
  loadConfig,
  saveConfig,
  createConfigTemplate,
  config,
};
