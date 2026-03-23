# 患者投诉信号增强器 (Patient Complaint Signal Amplifier)

用 LLM 从患者投诉文本自动提取原始意图，生成可执行的改进清单，帮助医院提高投诉处理效率和服务质量。

---

## 核心功能

- **智能意图提取**：使用 Anthropic/ OpenAI LLM 自动分析投诉文本，识别患者真实诉求
- **多格式支持**：支持 CSV、Excel 文件输入，也支持 API 调用和交互式文本输入
- **隐私保护**：自动识别并脱敏患者隐私信息（手机号、身份证、姓名、地址等）
- **可执行改进清单**：从投诉中提取可操作的服务改进项
- **分类统计**：按问题类型（态度/等待/效果/收费等）自动分类和统计
- **多输出格式**：支持 Markdown、JSON、HTML、PDF 格式输出
- **CLI + Web API + Web UI**：提供命令行、HTTP API 和 Web 界面多种使用方式

---

## 快速开始

### 安装

```bash
cd patient-complaint-signal-amplifier
npm install
```

### 配置 API Key

复制 `.env.example` 创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 API Key：

```
ANTHROPIC_API_KEY=your_anthropic_api_key_here
# 或
OPENAI_API_KEY=your_openai_api_key_here
```

### Try it out

```bash
# 使用示例数据快速测试
npx cli.js --input data/complaint_sample.csv --format csv --output results.md

# 查看帮助
npx cli.js --help
```

### 使用方法

#### 1. 命令行方式

```bash
# 处理 CSV 文件
npx cli.js --input data/complaints.csv --format csv --output results.md

# 处理 Excel 文件
npx cli.js --input data/complaints.xlsx --format excel --output results.json

# 交互式输入单条投诉
npx cli.js --interactive
```

#### 2. Web API 服务

```bash
# 启动 API 服务
npx server.js --port 3000

# API 端点
POST /analyze       # 单条投诉分析
POST /analyze-batch # 批量分析
GET  /health        # 健康检查
```

#### 3. Web 界面

```bash
# 启动 Web 服务（需先安装 Express）
npx express-server.js --port 8080

# 在浏览器打开 http://localhost:8080
```

---

## 数据格式

### 输入格式

CSV 文件格式（第一行为表头）：

```csv
id,content,timestamp,source
1,"挂号排队时间太长，等了1个小时",2025-01-15 09:30:00,线上预约
2,"医生态度不好，没有耐心回答问题",2025-01-15 10:15:00,门诊现场
```

字段说明：
- `id`: 投诉唯一标识
- `content`: 投诉内容（必填）
- `timestamp`: 投诉时间（可选）
- `source`: 投诉来源（可选）

### 输出格式

输出包含以下内容：
- 原始投诉内容
- 提取的真实意图
- 服务触点分析
- 问题类型分类
- 可执行改进项
- 改进优先级评分

---

## 配置

详细配置说明请参考 `docs/CONFIG.md`

主要配置项：
- LLM 模型选择（claude-3-5-sonnet、gpt-4 等）
- temperature（0-1，默认 0.3）
- max_tokens（默认 2048）
- 自定义 Prompt 关键词
- 分类规则配置

---

## API 文档

详细 API 文档请参考 `docs/API.md`

---

## 项目结构

```
patient-complaint-signal-amplifier/
├── bin/
│   └── cli.js              # CLI 入口
├── lib/
│   ├── loader.js           # 数据加载模块
│   ├── anonymizer.js       # 数据脱敏模块
│   ├── analyzer.js         # LLM 分析引擎
│   ├── transformer.js      # 意图转换模块
│   ├── reporter.js         # 报告生成模块
│   └── logger.js           # 日志模块
├── api/
│   └── index.js            # Web API 服务
├── web/
│   └── index.html          # Web UI
├── config/
│   ├── default.js          # 默认配置
│   └── prompt.js           # Prompt 配置
├── data/
│   └── complaint_sample.csv # 示例投诉数据
├── docs/
│   ├── README.md           # 使用文档
│   ├── API.md              # API 文档
│   └── CONFIG.md           # 配置说明
├── __tests__/
│   └── *.test.js           # 单元测试
├── .env.example            # 环境变量示例
├── .gitignore
├── package.json
└── README.md
```

---

## 示例输出

```
=== 投诉分析报告 ===

投诉ID: 1
原始内容: 挂号排队时间太长，等了1个小时

【意图提取】
真实意图: 减少挂号排队等待时间

【服务触点】
触点: 挂号流程
问题点: 排队时间过长

【问题分类】
主要类型: 等待问题

【可执行改进项】
1. 增加自助挂号机数量
2. 推广线上预约挂号
3. 优化现场导医引导

【优先级评分】
影响范围: 高
解决难度: 中
优先级: 8/10
```

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |

---

## 许可证

MIT License
