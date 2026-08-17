# Common Errors

## 401: Missing or Invalid Token

Check that `ZAOTUYA_API_KEY` is set, has not been revoked, and is sent as:

```text
Authorization: Bearer your-api-key
```

Never paste a Token into a GitHub issue. Revoke and replace any Token that was exposed.

## 400: Invalid Request

Common causes include a missing `model`/`prompt` or invalid JSON. Video creation uses `application/json`; reproduce with an unchanged repository example before adding custom parameters.

## 402: Insufficient Quota

Confirm the current per-request price, account balance, and Token quota. Do not retry blindly; first check whether a usage log or charge was already created.

## 404: Model or Task Not Found

- The model may not be available to your group. Check the live `GET /v1/models` response.
- A video task ID may be invalid, expired, or owned by another Token.
- There is no standalone `/status` page. Use `/api/status` for machine-readable health.

## 429: Rate Limited

Reduce concurrency and back off. Poll video status every 5 seconds rather than in a tight loop.

## 5xx, Upstream Failure, or Timeout

Record the request ID, model, UTC timestamp, and HTTP status. Never record the full Authorization header. Check the [Service health API](https://zaotuya.com/api/status), then open a GitHub issue with redacted details.

## Task Completed but Media Cannot Be Downloaded

When a video completes, read the short-lived signed `url` from the status response and download it immediately. The `/v1/videos/{id}/content` proxy may return 502 because of the upstream limitation. Image clients must support both `url` and `b64_json`; do not assume every result is PNG.
