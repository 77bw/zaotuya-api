import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const successStates = new Set(["completed", "succeeded", "success"]);
const failureStates = new Set(["failed", "failure", "cancelled", "canceled"]);
const defaultPrompt = "A glass koi lamp glowing on a desk while the camera slowly moves forward, no text";

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} before running this example.`);
  return value;
}

async function apiError(response) {
  const text = await response.text();
  try {
    const payload = JSON.parse(text);
    const error = payload.error ?? payload;
    return error.message ?? error.code ?? JSON.stringify(error);
  } catch {
    return text.slice(0, 500) || response.statusText;
  }
}

async function main() {
  const apiKey = requireEnv("ZAOTUYA_API_KEY");
  const baseUrl = (process.env.ZAOTUYA_BASE_URL || "https://zaotuya.com").replace(/\/$/, "");
  const model = process.argv[2] || "gemini-omni-flash";
  const output = process.argv[3] || "output/video.mp4";
  const prompt = process.argv[4] || defaultPrompt;
  const headers = { Authorization: `Bearer ${apiKey}` };

  const create = await fetch(`${baseUrl}/v1/videos`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ model, prompt }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!create.ok) throw new Error(`Task creation failed (${create.status}): ${await apiError(create)}`);
  let task = await create.json();
  const taskId = task.id ?? task.task_id;
  if (!taskId) throw new Error("Task creation succeeded without a task id.");
  console.log(`Created task ${taskId}`);

  const deadline = Date.now() + 900_000;
  while (Date.now() < deadline) {
    const statusResponse = await fetch(`${baseUrl}/v1/videos/${taskId}`, {
      headers,
      signal: AbortSignal.timeout(60_000),
    });
    if (!statusResponse.ok) throw new Error(`Status request failed (${statusResponse.status}): ${await apiError(statusResponse)}`);
    task = await statusResponse.json();
    const status = String(task.status ?? task.state ?? "").toLowerCase();
    console.log(`status=${status || "unknown"} progress=${task.progress ?? "-"}`);
    if (successStates.has(status)) break;
    if (failureStates.has(status)) throw new Error(`Video task failed: ${task.error ?? task.fail_reason ?? "unknown error"}`);
    await new Promise((resolve) => setTimeout(resolve, 5_000));
  }
  if (!successStates.has(String(task.status ?? task.state ?? "").toLowerCase())) {
    throw new Error("Video task did not finish within 900 seconds.");
  }

  const videoUrl = task.url ?? task.video_url ?? task.metadata?.result_urls?.[0];
  if (!videoUrl) throw new Error("Completed task contains no signed video URL.");
  const resultUrl = new URL(videoUrl);
  const downloadHeaders = resultUrl.host === new URL(baseUrl).host ? headers : {};
  const content = await fetch(resultUrl, { headers: downloadHeaders, signal: AbortSignal.timeout(240_000) });
  if (!content.ok) throw new Error(`Video download failed (${content.status}): ${await apiError(content)}`);
  const videoBytes = Buffer.from(await content.arrayBuffer());
  if (videoBytes.length < 12 || videoBytes.subarray(4, 8).toString() !== "ftyp") throw new Error("Downloaded result is not an MP4 file.");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, videoBytes);
  console.log(`Saved ${videoBytes.length} bytes to ${output}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
