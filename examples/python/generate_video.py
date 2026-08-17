#!/usr/bin/env python3
import argparse
import os
import time
from pathlib import Path
from urllib.parse import urlparse

import requests


DEFAULT_PROMPT = "A glass koi lamp glowing on a desk while the camera slowly moves forward, no text"
SUCCESS_STATES = {"completed", "succeeded", "success"}
FAILURE_STATES = {"failed", "failure", "cancelled", "canceled"}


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


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate one video with the ZaoTuYa API.")
    parser.add_argument("--model", default="gemini-omni-flash")
    parser.add_argument("--prompt", default=DEFAULT_PROMPT)
    parser.add_argument("--output", default="output/video.mp4")
    parser.add_argument("--poll-interval", type=float, default=5)
    parser.add_argument("--timeout", type=int, default=900)
    args = parser.parse_args()

    api_key = require_env("ZAOTUYA_API_KEY")
    base_url = os.environ.get("ZAOTUYA_BASE_URL", "https://zaotuya.com").rstrip("/")
    headers = {"Authorization": f"Bearer {api_key}"}
    response = requests.post(
        f"{base_url}/v1/videos",
        headers={**headers, "Content-Type": "application/json"},
        json={"model": args.model, "prompt": args.prompt},
        timeout=120,
    )
    if not response.ok:
        raise SystemExit(f"Task creation failed ({response.status_code}): {api_error(response)}")

    task = response.json()
    task_id = task.get("id") or task.get("task_id")
    if not task_id:
        raise SystemExit("Task creation succeeded without a task id.")
    print(f"Created task {task_id}")

    deadline = time.monotonic() + args.timeout
    while time.monotonic() < deadline:
        status_response = requests.get(f"{base_url}/v1/videos/{task_id}", headers=headers, timeout=60)
        if not status_response.ok:
            raise SystemExit(f"Status request failed ({status_response.status_code}): {api_error(status_response)}")
        task = status_response.json()
        status = str(task.get("status", task.get("state", ""))).lower()
        print(f"status={status or 'unknown'} progress={task.get('progress', '-')}")
        if status in SUCCESS_STATES:
            break
        if status in FAILURE_STATES:
            raise SystemExit(f"Video task failed: {task.get('error') or task.get('fail_reason') or 'unknown error'}")
        time.sleep(args.poll_interval)
    else:
        raise SystemExit(f"Video task did not finish within {args.timeout} seconds.")

    video_url = task.get("url") or task.get("video_url")
    if not video_url:
        result_urls = task.get("metadata", {}).get("result_urls", [])
        video_url = result_urls[0] if result_urls else None
    if not video_url:
        raise SystemExit("Completed task contains no signed video URL.")

    download_headers = headers if urlparse(video_url).netloc == urlparse(base_url).netloc else {}
    content = requests.get(video_url, headers=download_headers, timeout=240)
    if not content.ok:
        raise SystemExit(f"Video download failed ({content.status_code}): {api_error(content)}")
    if len(content.content) < 12 or content.content[4:8] != b"ftyp":
        raise SystemExit("Downloaded result is not an MP4 file.")
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(content.content)
    print(f"Saved {len(content.content)} bytes to {output}")


if __name__ == "__main__":
    main()
