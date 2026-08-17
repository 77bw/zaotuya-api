# 造图呀 API

[English](README_EN.md) | [注册](https://zaotuya.com/register) | [创建 Token](https://zaotuya.com/console/token) | [价格](https://zaotuya.com/pricing) | [Service health API](https://zaotuya.com/api/status)

[![CI](https://github.com/77bw/zaotuya-api/actions/workflows/ci.yml/badge.svg)](https://github.com/77bw/zaotuya-api/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

造图呀提供统一的图片与视频生成 API。本仓库包含公开文档、Python/Node.js 示例和真实生成样例，不包含服务端源码或任何 credential。

![真实图片样例](assets/nano-banana-2-1k.jpg)

[![视频样例 poster](assets/gemini-omni-flash-poster.jpg)](https://github.com/77bw/zaotuya-api/releases/tag/v0.1.0)

## 当前模型

价格以[实时价格页](https://zaotuya.com/pricing)和 `GET /v1/models` 为准。验证日期：2026-08-18。

| 模型 | 类型 | 价格 | 状态 | 验证说明 |
| --- | --- | ---: | --- | --- |
| `nano-banana-2-1k` | 图片 | `$0.03/次` | **Verified** | Chat stream，JPEG `1376x768`，655,307 bytes |
| `nano-banana-2-2k` | 图片 | `$0.07/次` | Beta | 后端完成但客户端 HTTP 524，未取得媒体 |
| `gemini-omni-flash-4s` | 视频 | `$0.10/次` | Beta | `/v1/videos` 不接受当前上游映射 |
| `gemini-omni-flash` | 视频 | `$0.30/次` | **Verified** | 任务成功，状态 `url` 下载 MP4，10 秒、`1280x720`、2,650,344 bytes |
| `gemini-omni-flash-10s` | 视频 | `$0.50/次` | Beta | `/v1/videos` 不接受当前上游映射 |

`Beta` 只表示本次没有可下载媒体证据，不代表固定输出或可用性保证。

## 快速开始

```bash
cp .env.example .env
# 编辑 .env，仅填写 ZAOTUYA_API_KEY
python -m pip install -r examples/python/requirements.txt
python examples/python/generate_image.py --model nano-banana-2-1k
python examples/python/generate_video.py --model gemini-omni-flash
```

Node.js 18+：

```bash
node examples/node/generate-image.mjs nano-banana-2-1k
node examples/node/generate-video.mjs gemini-omni-flash
```

## API 概览

| 操作 | 请求 |
| --- | --- |
| 查询模型 | `GET /v1/models` |
| 图片生成 | `POST /v1/chat/completions`，`stream: true` |
| 创建视频 | `POST /v1/videos`，JSON body |
| 查询视频 | `GET /v1/videos/{id}` |

所有请求使用 `Authorization: Bearer $ZAOTUYA_API_KEY`。视频完成后优先下载状态响应中的 `url`；该签名 URL 会过期，应立即下载。当前 `/v1/videos/{id}/content` 代理受上游限制，返回 502，不作为示例路径。

完整请求见[中文 API 文档](docs/zh-CN/api.md)或[English API reference](docs/en/api.md)。错误处理见[常见错误](docs/zh-CN/errors.md)。

## 安全与支持

- 只通过环境变量传入 `ZAOTUYA_API_KEY`，禁止提交真实 Key。
- Token 泄露后立即在控制台撤销并重新创建。
- Issue 中只提交 model、request ID、UTC 时间和脱敏错误。
- 使用问题和 bug 请通过 [GitHub Issues](https://github.com/77bw/zaotuya-api/issues) 提交。

本项目使用 [MIT License](LICENSE)。模型和厂商商标归其各自权利人所有；本服务不代表相关厂商官方产品。
