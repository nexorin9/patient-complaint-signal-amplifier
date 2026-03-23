# 患者投诉信号增强器 - 使用文档

## 目录

- [概述](#概述)
- [功能特性](#功能特性)
- [安装](#安装)
- [快速开始](#快速开始)
- [CLI 使用](#cli-使用)
- [API 使用](#api-使用)
- [配置](#配置)
- [数据格式](#数据格式)
- [常见问题](#常见问题)

## 概述

患者投诉信号增强器是一个 AI 驱动的工具，用于自动分析患者投诉文本，提取真实意图，生成可执行的改进清单。帮助医院提高投诉处理效率和服务质量。

**核心功能**：
- 智能意图提取：使用 LLM 分析投诉文本
- 多格式支持：CSV、Excel 文件输入
- 隐私保护：自动脱敏患者隐私信息
- 可执行改进：生成具体改进项和优先级评分
- 多种使用方式：CLI、Web API、Web UI

## 功能特性

| 特性 | 说明 |
|------|------|
| LLM 分析 | 使用 Claude/GPT 模型解析投诉意图 |
| 隐私脱敏 | 自动识别并脱敏电话、身份证、姓名等 |
| 批量处理 | 支持批量分析多条投诉 |
| 分类统计 | 按问题类型自动分类 |
| 报告生成 | Markdown、JSON、HTML、PDF 格式输出 |
| Web API | RESTful API 接口 |
| Web UI | 简洁直观的图形界面 |

## 安装

### 前置要求

- Node.js 16+ 或更高版本
- npm 或 yarn 包管理器

### 步骤

```bash
# 克隆或进入项目目录
cd patient-complaint-signal-amplifier

# 安装依赖
npm install

# 配置 API Key
cp .env.example .env
# 编辑 .env 文件，填入您的 API Key
```

## 快速开始

### 选项 1：使用 CLI

```bash
# 分析 CSV 文件
npx cli.js -i data/complaints.csv -f csv -o results.md

# 交互式输入
npx cli.js --interactive
```

### 选项 2：使用 Web API

```bash
# 启动 API 服务器
node api/index.js

# 在另一个终端测试
curl -X POST http://localhost:3000/analyze \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{"content": "挂号排队时间太长"}'
```

### 选项 3：使用 Web UI

```bash
# 启动 API 服务器（在后台）
node api/index.js &

# 在浏览器打开 web/index.html
# 或使用 http-server: npx http-server web/
```

## CLI 使用

### 命令格式

```
npx cli.js [参数]
```

### 常用参数

| 参数 | 简写 | 说明 |
|------|------|------|
| `--input` | `-i` | 输入文件路径 |
| `--output` | `-o` | 输出文件路径 |
| `--format` | `-f` | 输入格式：csv/excel/api |
| `--interactive` | `-p` | 交互式输入模式 |
| `--stats` | - | 输出分类统计 |
| `--debug` | - | 启用调试模式 |
| `--config` | - | 配置文件路径 |

### 示例

#### 分析 CSV 文件

```bash
npx cli.js -i data/complaints.csv -f csv -o results.md
```

#### 批量分析并显示统计

```bash
npx cli.js -i data/complaints.csv --stats -o report.md
```

#### 交互式输入单条投诉

```bash
npx cli.js --interactive
```

#### 使用调试模式

```bash
npx cli.js -i data.csv --debug
```

## API 使用

### 基本信息

- **Base URL**: http://localhost:3000
- **Content-Type**: application/json
- **Authentication**: X-API-Key header

### 端点

#### POST /analyze

单条投诉分析。

**请求**:
```json
{
  "content": "挂号排队时间太长，等了1个小时",
  "options": {
    "temperature": 0.3
  }
}
```

**响应**:
```json
{
  "success": true,
  "data": {
    "realIntent": "减少挂号排队等待时间",
    "serviceTouchpoints": ["挂号流程"],
    "problemType": {"primary": "等待问题"},
    "actionableItems": [...],
    "impactScore": 8
  }
}
```

#### POST /analyze-batch

批量投诉分析。

**请求**:
```json
{
  "complaints": [
    {"content": "挂号排队时间太长"},
    {"content": "医生态度不好"}
  ],
  "options": {
    "concurrency": 5
  }
}
```

**响应**:
```json
{
  "success": true,
  "data": [...],
  "statistics": {
    "total": 2,
    "avgScore": 8.5
  }
}
```

#### GET /health

健康检查。

#### GET /info

服务信息。

## 配置

### 环境变量

在 `.env` 文件中配置：

```env
# API Keys（二选一）
ANTHROPIC_API_KEY=your_anthropic_key
# 或
OPENAI_API_KEY=your_openai_key

# LLM 参数
LLM_MODEL=claude-3-5-sonnet-20241022
LLM_TEMPERATURE=0.3
LLM_MAX_TOKENS=2048

# Server
PORT=3000
```

### 配置文件

创建 `config.json`：

```json
{
  "model": "claude-3-5-sonnet-20241022",
  "temperature": 0.3,
  "maxTokens": 2048,
  "anonymize": true
}
```

使用：`npx cli.js -i data.csv --config config.json`

## 数据格式

### 输入格式

#### CSV 文件

```csv
id,content,timestamp,source
1,"挂号排队时间太长，等了1个小时",2025-01-15 09:30:00,线上预约
2,"医生态度不好，没有耐心",2025-01-15 10:15:00,门诊现场
```

支持的字段：
- `id` - 投诉 ID（可选）
- `content` - 投诉内容（必填）
- `timestamp` - 时间戳（可选）
- `source` - 来源渠道（可选）

#### Excel 文件

支持 .xlsx 和 .xls 格式，首行应包含表头。

### 输出格式

#### Markdown

```markdown
=== 投诉分析报告 ===

【真实意图】
减少挂号排队等待时间

【服务触点】
- 挂号流程

【问题分类】
主要类型: 等待问题

【可执行改进项】
1. [高] 增加自助挂号机数量
   说明: 提高挂号效率
```

#### JSON

```json
{
  "realIntent": "减少挂号排队等待时间",
  "serviceTouchpoints": ["挂号流程"],
  "problemType": {"primary": "等待问题"},
  "actionableItems": [...],
  "impactScore": 8
}
```

## 常见问题

### Q: 如何获取 API Key？

**A**:
- Anthropic: 访问 https://console.anthropic.com
- OpenAI: 访问 https://platform.openai.com

### Q: 支持哪些模型？

**A**:
- Anthropic: claude-3-5-sonnet, claude-3-opus, claude-3-sonnet
- OpenAI: gpt-4o, gpt-4o-mini, gpt-4-turbo

### Q: 数据安全吗？

**A**:
- 所有数据处理在您的本地环境进行
- API Key 不会上传到任何服务器
- 建议使用本地 AI API 或可信的云服务

### Q: 如何自定义分析规则？

**A**:
- 修改 `lib/analyzer.js` 中的 prompt 模板
- 或创建自定义 prompt 文件，使用 `--config` 指定

### Q: 处理大量数据会很慢吗？

**A**:
- 批量分析支持并发处理（默认 3 并发）
- 可通过配置调整并发数
- 100 条投诉通常在 1-2 分钟内完成

## 技术支持

如有问题，请查看：
- `docs/API.md` - API 接口文档
- `docs/CONFIG.md` - 配置说明
- `CLAUDE.md` - 项目说明

---

**提示**: 首次使用建议阅读完整文档，然后通过交互式模式尝试。
