#!/usr/bin/env python3
import argparse
import base64
import json
import os
import re
from pathlib import Path
from urllib.parse import urlparse

import requests


DEFAULT_PROMPT = "A translucent glass koi-shaped lamp on a clean studio desk, soft daylight, no text"


def require_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise SystemExit(f"Set {name} before running this example.")
    return value


def api_error(response: requests.Response) -> str:
    try:
        payload = response.json()
        error = payload.get("error", payload)
        if isinstance(error, dict):
            return str(error.get("message") or error.get("code") or error)
        return str(error)
    except ValueError:
        return response.text[:500] or response.reason


def image_extension(data: bytes) -> str:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return ".webp"
    raise SystemExit("The result is not a supported PNG, JPEG, or WEBP image.")


def download(url: str, api_key: str, base_url: str) -> bytes:
    headers = {}
    if urlparse(url).netloc == urlparse(base_url).netloc:
        headers["Authorization"] = f"Bearer {api_key}"
    response = requests.get(url, headers=headers, timeout=180)
    if not response.ok:
        raise SystemExit(f"Image download failed ({response.status_code}): {api_error(response)}")
    return response.content


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate one image with the ZaoTuYa API.")
    parser.add_argument("--model", default="nano-banana-2-1k")
    parser.add_argument("--prompt", default=DEFAULT_PROMPT)
    parser.add_argument("--output", default="output/image")
    args = parser.parse_args()

    api_key = require_env("ZAOTUYA_API_KEY")
    base_url = os.environ.get("ZAOTUYA_BASE_URL", "https://zaotuya.com").rstrip("/")
    response = requests.post(
        f"{base_url}/v1/chat/completions",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json={
            "model": args.model,
            "messages": [{"role": "user", "content": args.prompt}],
            "stream": True,
        },
        stream=True,
        timeout=(30, 900),
    )
    if not response.ok:
        raise SystemExit(f"Generation failed ({response.status_code}): {api_error(response)}")

    content = []
    for line in response.iter_lines(decode_unicode=True):
        if not line or not line.startswith("data:"):
            continue
        event = line[5:].strip()
        if event == "[DONE]":
            continue
        try:
            item = json.loads(event)
            value = item.get("choices", [{}])[0].get("delta", {}).get("content")
            if value:
                content.append(value)
        except (ValueError, IndexError, TypeError):
            continue

    text = "".join(content)
    data_match = re.search(r"data:(image/[A-Za-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)", text)
    urls = re.findall(r"https?://[^\s\])>\"']+", text)
    if data_match:
        image_bytes = base64.b64decode(data_match.group(2))
    elif urls:
        image_bytes = download(urls[-1], api_key, base_url)
    else:
        raise SystemExit("Generation succeeded without an image URL or base64 result.")

    output = Path(args.output)
    if not output.suffix:
        output = output.with_suffix(image_extension(image_bytes))
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(image_bytes)
    print(f"Saved {len(image_bytes)} bytes to {output}")


if __name__ == "__main__":
    main()
