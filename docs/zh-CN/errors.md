# 常见错误

## 401：Token 无效或缺失

检查 `ZAOTUYA_API_KEY` 是否已设置、是否被撤销，以及请求头是否为：

```text
Authorization: Bearer your-api-key
```

不要在 GitHub Issue 中粘贴 Token。若 Token 曾公开，立即在控制台撤销并重新创建。

## 400：请求参数错误

常见原因包括缺少 `model`/`prompt` 或 JSON 无效。视频创建请求使用 `application/json`，先用仓库中的原始示例复现，再逐项增加自定义参数。

## 402：额度不足

在价格页确认当前单次价格，并检查控制台余额和 Token 的额度限制。失败后不要盲目重试，先确认是否已经产生使用日志或扣费。

## 404：模型或任务不存在

- 模型可能未对当前分组开放，使用 `GET /v1/models` 确认实时列表。
- 视频 task ID 可能错误、过期或不属于当前 Token。
- 当前没有独立的 `/status` 页面；健康接口是 `/api/status`。

## 429：请求频率过高

降低并发并采用退避。视频状态轮询建议间隔 5 秒，不要用紧密循环持续请求。

## 5xx、上游失败或超时

记录响应中的 request ID、model、UTC 时间和 HTTP status。不要记录完整 Authorization header。先检查 [Service health API](https://zaotuya.com/api/status)，再通过 GitHub Issue 提交已脱敏信息。

## 任务完成但媒体无法下载

视频完成后从状态响应读取短期签名 `url` 并立即下载；当前 `/v1/videos/{id}/content` 代理受上游限制可能返回 502。图片客户端需要同时处理 `url` 与 `b64_json`；不要假设结果一定是 PNG。
