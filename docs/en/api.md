# API Reference

## Basics

- Base URL: `https://zaotuya.com`
- Authentication: `Authorization: Bearer $ZAOTUYA_API_KEY`
- Token console: <https://zaotuya.com/console/token>
- Pricing: <https://zaotuya.com/pricing>
- Health check: <https://zaotuya.com/api/status>

Pass the API key through an environment variable only. Never put it in source, screenshots, Issues, or logs.

## List Models

```bash
curl "https://zaotuya.com/v1/models" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY"
```

## Image Generation

The verified image path uses the Chat-compatible streaming endpoint:

```bash
curl "https://zaotuya.com/v1/chat/completions" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"nano-banana-2-1k","messages":[{"role":"user","content":"A glass koi lamp on a clean desk, soft daylight, no text"}],"stream":true}'
```

The response is SSE. Join `choices[].delta.content`, then extract an image URL or `data:image/...;base64,...` and detect JPEG, PNG, or WEBP from the downloaded bytes.

```text
data: {"choices":[{"delta":{"content":"![image](https://...)"}}]}
data: [DONE]
```

Runnable handling is in `examples/python/generate_image.py` and `examples/node/generate-image.mjs`.

## Video Generation

### Create a task

```bash
curl "https://zaotuya.com/v1/videos" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gemini-omni-flash","prompt":"A glass koi lamp glowing on a desk, slow camera move, no text"}'
```

Example response:

```json
{"id":"task_...","status":"queued","model":"omni"}
```

### Poll and download

```bash
curl "https://zaotuya.com/v1/videos/$TASK_ID" \
  -H "Authorization: Bearer $ZAOTUYA_API_KEY"
```

When complete, the response contains `status: "completed"` and a short-lived signed `url`. Download it immediately without an API key:

```bash
curl "$VIDEO_URL" --output video.mp4
```

Do not poll unknown states forever. The examples poll every 5 seconds and time out after 15 minutes. The `/v1/videos/{id}/content` proxy currently returns 502 because the upstream does not expose that path, so examples use the status `url`.

## Examples

```bash
export ZAOTUYA_API_KEY="your-api-key"
python examples/python/generate_image.py --model nano-banana-2-1k
python examples/python/generate_video.py --model gemini-omni-flash
```

The Node.js 18+ examples use the same requests and response fields. See [Troubleshooting](errors.md) for errors.
