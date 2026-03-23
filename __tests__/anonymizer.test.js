/**
 * 数据脱敏模块单元测试
 * 测试隐私信息识别和脱敏功能
 */

import anonymizerModule from '../lib/anonymizer.js';

const {
  anonymizePhone,
  anonymizeIDCard,
  anonymizeName,
  anonymizeAddress,
  anonymizeEmail,
  anonymizeBank,
  anonymizeAll,
  anonymizeBatch,
} = anonymizerModule;

describe('Anonymizer Module', () => {
  describe('anonymizePhone', () => {
    test('应该替换手机号码', () => {
      const text = '我的电话是 13800138000，请联系我';
      const result = anonymizePhone(text);
      expect(result).not.toContain('13800138000');
      expect(result).toContain('[PHONE]');
    });

    test('应该替换固话号码', () => {
      const text = '固话：010-12345678';
      const result = anonymizePhone(text);
      expect(result).not.toContain('010-12345678');
      expect(result).toContain('[PHONE]');
    });

    test('没有电话号码时保持不变', () => {
      const text = '这是一条没有电话号码的文本';
      const result = anonymizePhone(text);
      expect(result).toBe(text);
    });
  });

  describe('anonymizeIDCard', () => {
    test('应该替换身份证号', () => {
      const text = '我的身份证是 110101199003072316';
      const result = anonymizeIDCard(text);
      expect(result).not.toContain('110101199003072316');
      expect(result).toContain('[IDCARD]');
    });

    test('18位身份证号应该被替换', () => {
      const id = '440301199001011234';
      const text = `身份证号：${id}`;
      const result = anonymizeIDCard(text);
      expect(result).not.toContain(id);
      expect(result).toContain('[IDCARD]');
    });

    test('没有身份证号时保持不变', () => {
      const text = '这是一条没有身份证号的文本';
      const result = anonymizeIDCard(text);
      expect(result).toBe(text);
    });
  });

  describe('anonymizeName', () => {
    test('应该替换常见姓名', () => {
      const text = '张三说：我有问题要反馈';
      const result = anonymizeName(text);
      expect(result).not.toContain('张三');
      expect(result).toContain('[NAME]');
    });

    test('应该替换多个姓名', () => {
      const text = '张三和李四一起去了医院';
      const result = anonymizeName(text);
      expect(result).not.toContain('张三');
      expect(result).not.toContain('李四');
      expect(result).toContain('[NAME]');
    });

    test('医院相关词汇不应被替换', () => {
      const text = '张医生在医院工作';
      const result = anonymizeName(text);
      // "张医生" 不应被替换，因为包含白名单词汇"医生"
      expect(result).toContain('张医生');
    });
  });

  describe('anonymizeAddress', () => {
    test('应该替换地址信息', () => {
      const text = '我住在北京市朝阳区建国路88号';
      const result = anonymizeAddress(text);
      expect(result).not.toContain('北京市朝阳区建国路88号');
      expect(result).toContain('[ADDRESS]');
    });

    test('应该替换详细地址', () => {
      const text = '地址：上海市浦东新区张杨路500号';
      const result = anonymizeAddress(text);
      expect(result).not.toContain('上海市浦东新区张杨路500号');
      expect(result).toContain('[ADDRESS]');
    });

    test('没有地址时保持不变', () => {
      const text = '这是一条没有地址的文本';
      const result = anonymizeAddress(text);
      expect(result).toBe(text);
    });
  });

  describe('anonymizeEmail', () => {
    test('应该替换邮箱地址', () => {
      const text = '邮箱是 test@example.com，请联系';
      const result = anonymizeEmail(text);
      expect(result).not.toContain('test@example.com');
      expect(result).toContain('[EMAIL]');
    });

    test('应该替换多种邮箱格式', () => {
      const text = '联系邮箱：user.name@hospital.com 或 admin@med.org';
      const result = anonymizeEmail(text);
      expect(result).not.toContain('user.name@hospital.com');
      expect(result).not.toContain('admin@med.org');
      expect(result).toMatch(/\[EMAIL\].*\[EMAIL\]/);
    });

    test('没有邮箱时保持不变', () => {
      const text = '这是一条没有邮箱的文本';
      const result = anonymizeEmail(text);
      expect(result).toBe(text);
    });
  });

  describe('anonymizeBank', () => {
    test('应该替换银行卡号', () => {
      const text = '银行卡号：6222021101123456789';
      const result = anonymizeBank(text);
      expect(result).not.toContain('6222021101123456789');
      expect(result).toContain('[BANK]');
    });

    test('16位银行卡号应该被替换', () => {
      const card = '6222021101123456';
      const text = `银行卡：${card}`;
      const result = anonymizeBank(text);
      expect(result).not.toContain(card);
      expect(result).toContain('[BANK]');
    });

    test('没有银行卡号时保持不变', () => {
      const text = '这是一条没有银行卡号的文本';
      const result = anonymizeBank(text);
      expect(result).toBe(text);
    });
  });

  describe('anonymizeAll', () => {
    test('应该批量替换所有隐私信息', () => {
      const text = '张三（13800138000）身份证 110101199003072316 住在北京市朝阳区';
      const result = anonymizeAll(text);

      expect(result).not.toContain('张三');
      expect(result).not.toContain('13800138000');
      expect(result).not.toContain('110101199003072316');
      expect(result).not.toContain('北京市朝阳区');
      expect(result).toContain('[NAME]');
      expect(result).toContain('[PHONE]');
      expect(result).toContain('[IDCARD]');
      expect(result).toContain('[ADDRESS]');
    });

    test('没有隐私信息时保持不变', () => {
      const text = '这是一条没有隐私信息的文本';
      const result = anonymizeAll(text);
      expect(result).toBe(text);
    });
  });

  describe('anonymizeBatch', () => {
    test('应该处理投诉数据数组', async () => {
      const complaints = [
        { id: 1, content: '张三反映：13800138000 有投诉', timestamp: '2024-01-01' },
        { id: 2, content: '李四反映：13900139000 问题', timestamp: '2024-01-02' },
      ];

      const anonymized = anonymizeBatch(complaints);

      expect(anonymized.length).toBe(2);
      expect(anonymized[0].content).not.toContain('张三');
      expect(anonymized[0].content).not.toContain('13800138000');
      expect(anonymized[1].content).not.toContain('李四');
      expect(anonymized[1].content).not.toContain('13900139000');
    });

    test('应该保留原始投诉属性', () => {
      const complaints = [
        { id: 1, content: '测试', timestamp: '2024-01-01', source: '电话' },
      ];

      const anonymized = anonymizeBatch(complaints);

      expect(anonymized[0].id).toBe(1);
      expect(anonymized[0].timestamp).toBe('2024-01-01');
      expect(anonymized[0].source).toBe('电话');
    });
  });
});
