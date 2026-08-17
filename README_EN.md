# ZaoTuYa API

[中文](README.md) | [Register](https://zaotuya.com/register) | [Create Token](https://zaotuya.com/console/token) | [Pricing](https://zaotuya.com/pricing) | [Service health API](https://zaotuya.com/api/status)

[![CI](https://github.com/77bw/zaotuya-api/actions/workflows/ci.yml/badge.svg)](https://github.com/77bw/zaotuya-api/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

ZaoTuYa provides one API for image and video generation. This repository contains public docs, runnable Python/Node.js examples, and real generation samples. It contains no server source or credentials.

![Verified image sample](assets/nano-banana-2-1k.jpg)

[![Video sample poster](assets/gemini-omni-flash-poster.jpg)](https://github.com/77bw/zaotuya-api/releases/tag/v0.1.0)

## Current Models

Use the [live pricing page](https://zaotuya.com/pricing) and `GET /v1/models` as the source of truth. Validation date: 2026-08-18.

| Model | Type | Price | Status | Validation |
| --- | --- | ---: | --- | --- |
| `nano-banana-2-1k` | Image | `$0.03/request` | **Verified** | Chat stream; JPEG `1376x768`, 655,307 bytes |
| `nano-banana-2-2k` | Image | `$0.07/request` | Beta | Backend completed but the client received HTTP 524; no media |
| `gemini-omni-flash-4s` | Video | `$0.10/request` | Beta | `/v1/videos` rejects the current upstream mapping |
| `gemini-omni-flash` | Video | `$0.30/request` | **Verified** | Task succeeded; status `url` downloaded as MP4, 10s, `1280x720`, 2,650,344 bytes |
| `gemini-omni-flash-10s` | Video | `$0.50/request` | Beta | `/v1/videos` rejects the current upstream mapping |

`Beta` means this run did not produce downloadable media evidence; it is not a promise of availability or fixed output.

## Quick Start

```bash
cp .env.example .env
# Edit .env and set ZAOTUYA_API_KEY only
python -m pip install -r examples/python/requirements.txt
python examples/python/generate_image.py --model nano-banana-2-1k
python examples/python/generate_video.py --model gemini-omni-flash
```

Node.js 18+:

```bash
node examples/node/generate-image.mjs nano-banana-2-1k
node examples/node/generate-video.mjs gemini-omni-flash
```

## API Overview

| Operation | Request |
| --- | --- |
| List models | `GET /v1/models` |
| Image generation | `POST /v1/chat/completions` with `stream: true` |
| Create video | `POST /v1/videos` with a JSON body |
| Retrieve video | `GET /v1/videos/{id}` |

Every request uses `Authorization: Bearer $ZAOTUYA_API_KEY`. When a video completes, download the `url` in the status response immediately; it is a short-lived signed URL. The `/v1/videos/{id}/content` proxy currently returns 502 because the upstream does not expose that path, so it is not used by the examples.

See the [Chinese API guide](docs/zh-CN/api.md) or [English API reference](docs/en/api.md). Error handling is documented in [Troubleshooting](docs/en/errors.md).

## Security and Support

- Pass `ZAOTUYA_API_KEY` through an environment variable only. Never commit a real key.
- Revoke and replace a leaked Token in the console immediately.
- Include only the model, request ID, UTC timestamp, and redacted errors in Issues.
- Use [GitHub Issues](https://github.com/77bw/zaotuya-api/issues) for questions and bug reports.

This project is available under the [MIT License](LICENSE). Model and vendor trademarks belong to their respective owners. This service is not an official vendor product.
