# API 接口文档

## 基本信息

- **Base URL**: `http://localhost:3000`
- **Content-Type**: `application/json`
- **Authentication**: `X-API-Key` headers

## 认证

所有 API 端点需要认证。在请求头中添加：

```
X-API-Key: your-api-key
```

或者使用 URL 参数：

```
GET /health?apiKey=your-api-key
```

## 端点详情

### POST /analyze

单条投诉分析。

**Request**

```json
{
  "content": "挂号排队时间太长，等了1个小时",
  "options": {
    "temperature": 0.3,
    "maxTokens": 2048
  }
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `content` | string | 是 | 投诉文本 |
| `options.temperature` | number | 否 | LLM temperature，默认 0.3 |
| `options.maxTokens` | number | 否 | LLM max tokens，默认 2048 |

**Response**

```json
{
  "success": true,
  "data": {
    "originalComplaint": "挂号排队时间太长，等了1个小时",
    "realIntent": "减少挂号排队等待时间",
    "serviceTouchpoints": ["挂号流程"],
    "problemType": {
      "primary": "等待问题",
      "secondary": []
    },
    "actionableItems": [
      {
        "item": "增加自助挂号机数量",
        "priority": "高",
        "reason": "提高挂号效率"
      }
    ],
    "keywords": ["挂号", "排队", "等待"],
    "sentiment": "负面",
    "urgency": "高",
    "impactScore": 8
  },
  "metadata": {
    "timestamp": "2025-01-15T10:30:00.000Z"
  }
}
```

### POST /analyze-batch

批量投诉分析。

**Request**

```json
{
  "complaints": [
    {
      "content": "挂号排队时间太长"
    },
    {
      "content": "医生态度不好"
    }
  ],
  "options": {
    "concurrency": 5,
    "temperature": 0.3
  }
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `complaints` | array | 是 | 投诉数组 |
| `options.concurrency` | number | 否 | 并发数，默认 5 |
| `options.temperature` | number | 否 | LLM temperature |

**Response**

```json
{
  "success": true,
  "data": [
    {
      "realIntent": "减少挂号排队等待时间",
      "impactscore": 8,
      ...
    }
  ],
  "statistics": {
    "total": 2,
    "avgScore": 8.5,
    "typeDistribution": {
      "等待问题": 1,
      "态度问题": 1
    }
  },
  "metadata": {
    "timestamp": "2025-01-15T10:30:00.000Z",
    "total": 2
  }
}
```

### GET /health

健康检查端点。

**Response**

```json
{
  "status": "ok",
  "service": "complaint-amplifier-api",
  "timestamp": "2025-01-15T10:30:00.000Z"
}
```

### GET /info

服务信息端点。

**Response**

```json
{
  "name": "患者投诉信号增强器 API",
  "version": "1.0.0",
  "endpoints": {
    "/health": "健康检查",
    "/analyze": "单条投诉分析",
    "/analyze-batch": "批量投诉分析",
    "/stats": "统计信息"
  },
  "config": {
    "model": "claude-3-5-sonnet-20241022",
    "temperature": 0.3
  }
}
```

### GET /stats

统计信息端点。

**Response**

```json
{
  "success": true,
  "data": {
    "totalComplaints": 0,
    "avgScore": 0,
    "typeDistribution": {
      "态度问题": 0,
      "等待问题": 0
    }
  },
  "metadata": {
    "timestamp": "2025-01-15T10:30:00.000Z"
  }
}
```

## 错误处理

### 400 Bad Request

```json
{
  "error": "Invalid input",
  "message": "必须提供 content 字段（字符串）"
}
```

### 401 Unauthorized

```json
{
  "error": "Unauthorized",
  "message": "请提供有效的 API Key"
}
```

### 500 Internal Server Error

```json
{
  "success": false,
  "error": "Analysis failed",
  "message": "分析失败，请检查 API Key 和输入内容"
}
```

## 使用示例

### cURL

```bash
# 单条分析
curl -X POST http://localhost:3000/analyze \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{"content": "挂号排队时间太长"}'

# 批量分析
curl -X POST http://localhost:3000/analyze-batch \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "complaints": [
      {"content": "挂号排队时间太长"},
      {"content": "医生态度不好"}
    ]
  }'
```

### JavaScript

```javascript
const apiKey = 'your-api-key';

// 单条分析
async function analyze(complaint) {
  const response = await fetch('http://localhost:3000/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey
    },
    body: JSON.stringify({ content: complaint })
  });
  return await response.json();
}

// 批量分析
async function analyzeBatch(complaints) {
  const response = await fetch('http://localhost:3000/analyze-batch', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey
    },
    body: JSON.stringify({ complaints })
  });
  return await response.json();
}
```

### Python

```python
import requests

API_KEY = 'your-api-key'
BASE_URL = 'http://localhost:3000'

def analyze(complaint):
    response = requests.post(
        f'{BASE_URL}/analyze',
        json={'content': complaint},
        headers={'X-API-Key': API_KEY}
    )
    return response.json()

def analyze_batch(complaints):
    response = requests.post(
        f'{BASE_URL}/analyze-batch',
        json={'complaints': complaints},
        headers={'X-API-Key': API_KEY}
    )
    return response.json()
```

## 响应字段说明

### data 对象

| 字段 | 类型 | 说明 |
|------|------|------|
| `originalComplaint` | string | 原始投诉内容 |
| `realIntent` | string | 提取的真实意图 |
| `serviceTouchpoints` | array | 服务触点列表 |
| `problemType.primary` | string | 主要问题类型 |
| `problemType.secondary` | array | 次要问题类型 |
| `actionableItems` | array | 可执行改进项 |
| `keywords` | array | 关键词列表 |
| `sentiment` | string | 情绪倾向（正面/负面/中性） |
| `urgency` | string | 紧急程度（高/中/低） |
| `impactScore` | number | 优先级评分 (1-10) |

### actionableItems 项

| 字段 | 类型 | 说明 |
|------|------|------|
| `item` | string | 改进项描述 |
| `priority` | string | 优先级（高/中/低） |
| `reason` | string | 优先级说明 |
