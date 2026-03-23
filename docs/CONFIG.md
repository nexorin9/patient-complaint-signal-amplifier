# 配置说明

## 配置文件位置

配置可以通过以下方式设置：

1. **环境变量** (推荐用于开发和生产)
2. **配置文件** (用于持久化配置)
3. **CLI 参数** (用于临时覆盖)

## 环境变量

创建 `.env` 文件：

```env
# API Keys（二选一）
ANTHROPIC_API_KEY=your_anthropic_api_key_here
# 或
OPENAI_API_KEY=your_openai_api_key_here

# LLM 参数
LLM_MODEL=claude-3-5-sonnet-20241022
LLM_TEMPERATURE=0.3
LLM_MAX_TOKENS=2048

# 服务器配置
PORT=3000

# 可选：自定义配置文件路径
CONFIG_PATH=./config.json
```

## 配置文件

创建 `config.json` 文件：

```json
{
  "model": "claude-3-5-sonnet-20241022",
  "temperature": 0.3,
  "maxTokens": 2048,
  "concurrency": 3,
  "maxRetries": 3,
  "anonymize": true,
  "report": {
    "includeTimestamp": true,
    "includeComplaintId": true
  },
  "anonymizeConfig": {
    "phoneMask": "[PHONE]",
    "idCardMask": "[IDCARD]",
    "nameMask": "[NAME]",
    "addressMask": "[ADDRESS]"
  }
}
```

### 配置项说明

| 配置项 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `model` | string | `claude-3-5-sonnet-20241022` | LLM 模型名称 |
| `temperature` | number | `0.3` | LLM temperature (0-1) |
| `maxTokens` | number | `2048` | LLM 最大输出 token 数 |
| `concurrency` | number | `3` | 批量分析并发数 |
| `maxRetries` | number | `3` | 分析失败重试次数 |
| `anonymize` | boolean | `true` | 是否启用数据脱敏 |
| `port` | number | `3000` | API 服务器端口 |
| `report` | object | - | 报告配置 |
| `report.includeTimestamp` | boolean | `true` | 是否在报告中包含时间戳 |
| `report.includeComplaintId` | boolean | `true` | 是否在报告中包含投诉 ID |
| `anonymizeConfig` | object | - | 脱敏配置 |

## CLI 配置参数

```bash
# 指定配置文件
npx cli.js -i data.csv --config config.json

# 覆盖模型
npx cli.js -i data.csv --model gpt-4o-mini

# 覆盖 temperature
npx cli.js -i data.csv --temperature 0.5

# 覆盖 maxTokens
npx cli.js -i data.csv --max-tokens 4096
```

## Prompt 配置

创建 `prompt.txt` 文件：

```
你是一个专业的医疗投诉分析助手。

请从患者投诉文本中提取：
1. 真实意图
2. 服务触点
3. 问题类型
4. 可执行改进项

输出 JSON 格式：
{
  "realIntent": "...",
  "serviceTouchpoints": ["..."],
  "problemType": {"primary": "..."},
  "actionableItems": [{"item": "..."}]
}
```

使用自定义 Prompt：

```bash
npx cli.js -i data.csv --prompt prompt.txt
```

## 分析参数配置

### 问题类型分类

在 `config.json` 中配置自定义问题类型：

```json
{
  "problemTypes": {
    "态度问题": ["态度", "服务态度", "不耐烦", "冷漠"],
    "等待问题": ["排队", "等待", "等候", "排队时间"],
    "效果问题": ["效果", "治疗", "疗效", "不好"],
    "收费问题": ["收费", "费用", "贵", "不明"],
    "环境问题": ["环境", "卫生", "嘈杂", "拥挤"],
    "流程问题": ["流程", "手续", "复杂", "繁琐"]
  }
}
```

### 优先级评分规则

在 `config.json` 中配置评分规则：

```json
{
  "scoringRules": {
    "urgency": {
      "高": 2,
      "中": 0,
      "低": -2
    },
    "problemTypes": {
      "态度问题": 2,
      "效果问题": 2,
      "等待问题": 1,
      "收费问题": 1,
      "环境问题": -1,
      "流程问题": -1
    }
  }
}
```

## 示例配置

### 开发环境

```env
LLM_MODEL=claude-3-5-sonnet-20241022
LLM_TEMPERATURE=0.3
LLM_MAX_TOKENS=2048
PORT=3000
```

### 生产环境

```env
LLM_MODEL=claude-3-opus-20240229
LLM_TEMPERATURE=0.2
LLM_MAX_TOKENS=4096
PORT=3000
MAX_CONNECTIONS=100
```

### 低成本测试

```env
LLM_MODEL=claude-3-haiku-20240307
LLM_TEMPERATURE=0.3
LLM_MAX_TOKENS=1024
PORT=3000
```

## 配置优先级

配置加载顺序（从低到高）：

1. 默认值
2. 配置文件 (`config.json`)
3. 环境变量 (`.env`)
4. CLI 参数

高优先级会覆盖低优先级的配置。

## 验证配置

使用以下命令验证配置：

```bash
npx cli.js config
```

输出当前配置信息。
