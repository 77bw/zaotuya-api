# API 文档

## 基本信息

- Base URL：`https://zaotuya.com`
- 认证：`Authorization: Bearer $ZAOTUYA_API_KEY`
- Token：<https://zaotuya.com/console/token>
- 价格：<https://zaotuya.com/pricing>
- 健康检查：<https://zaotuya.com/api/status>

只通过环境变量传入 API key，不要把 key 写进源码、截图、Issue 或日志。

## 查询模型

```bash
curl "https://zaotuya.com/v1/models" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY"
```

## 图片生成

当前已验证的图片调用使用 Chat-compatible 流式接口：

```bash
curl "https://zaotuya.com/v1/chat/completions" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"nano-banana-2-1k","messages":[{"role":"user","content":"A glass koi lamp on a clean desk, soft daylight, no text"}],"stream":true}'
```

响应是 SSE。把 `choices[].delta.content` 拼接起来，提取其中的图片 URL 或 `data:image/...;base64,...`，下载后按文件签名识别 JPEG、PNG 或 WEBP。

```text
data: {"choices":[{"delta":{"content":"![image](https://...)"}}]}
data: [DONE]
```

完整保存逻辑见 `examples/python/generate_image.py` 和 `examples/node/generate-image.mjs`。

## 视频生成

### 创建任务

```bash
curl "https://zaotuya.com/v1/videos" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gemini-omni-flash","prompt":"A glass koi lamp glowing on a desk, slow camera move, no text"}'
```

示例响应：

```json
{"id":"task_...","status":"queued","model":"omni"}
```

### 轮询并下载

```bash
curl "https://zaotuya.com/v1/videos/$TASK_ID" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY"
```

完成响应包含 `status: "completed"` 和短期签名 `url`。立即下载这个 `url`，不需要再加 API key：

```bash
curl "$VIDEO_URL" --output video.mp4
```

未知状态不要无限轮询；示例默认每 5 秒轮询，15 分钟超时。当前 `/v1/videos/{id}/content` 代理会因上游未提供对应路径而返回 502，故示例使用状态响应中的 `url`。

## 示例

```bash
export ZAOTUYA_API_KEY="your-api-key"
python examples/python/generate_image.py --model nano-banana-2-1k
python examples/python/generate_video.py --model gemini-omni-flash
```

Node.js 18+ 示例使用相同请求和响应字段。错误说明见[常见错误](errors.md)。
