import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const defaultPrompt = "A translucent glass koi-shaped lamp on a clean studio desk, soft daylight, no text";

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} before running this example.`);
  return value;
}

function imageExtension(data) {
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return ".png";
  if (data[0] === 255 && data[1] === 216 && data[2] === 255) return ".jpg";
  if (data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP") return ".webp";
  throw new Error("The result is not a supported PNG, JPEG, or WEBP image.");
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
  const model = process.argv[2] || "nano-banana-2-1k";
  let output = process.argv[3] || "output/image";
  const prompt = process.argv[4] || defaultPrompt;
  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], stream: true }),
    signal: AbortSignal.timeout(900_000),
  });
  if (!response.ok) throw new Error(`Generation failed (${response.status}): ${await apiError(response)}`);

  let buffer = "";
  let text = "";
  for await (const chunk of response.body) {
    buffer += Buffer.from(chunk).toString("utf8");
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const event = line.slice(5).trim();
      if (event === "[DONE]") continue;
      try {
        const item = JSON.parse(event);
        const value = item.choices?.[0]?.delta?.content;
        if (value) text += value;
      } catch {
        // Ignore keep-alive or incomplete SSE lines.
      }
    }
  }

  const dataMatch = text.match(/data:(image\/[A-Za-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/);
  const urls = [...text.matchAll(/https?:\/\/[^\s\])>"']+/g)].map((match) => match[0]);
  let imageBytes;
  if (dataMatch) {
    imageBytes = Buffer.from(dataMatch[2], "base64");
  } else if (urls.length) {
    const resultUrl = new URL(urls.at(-1));
    const headers = resultUrl.host === new URL(baseUrl).host ? { Authorization: `Bearer ${apiKey}` } : {};
    const download = await fetch(resultUrl, { headers, signal: AbortSignal.timeout(180_000) });
    if (!download.ok) throw new Error(`Image download failed (${download.status}): ${await apiError(download)}`);
    imageBytes = Buffer.from(await download.arrayBuffer());
  } else {
    throw new Error("Generation succeeded without an image URL or base64 result.");
  }

  if (!/\.[A-Za-z0-9]+$/.test(output)) output += imageExtension(imageBytes);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, imageBytes);
  console.log(`Saved ${imageBytes.length} bytes to ${output}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
