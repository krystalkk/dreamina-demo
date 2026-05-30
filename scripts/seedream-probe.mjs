#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ENDPOINT = "https://ark.cn-beijing.volces.com/api/v3/images/generations";
const DEFAULT_MODEL = "doubao-seedream-5-0-lite-260128";

const args = new Map();
for (let i = 2; i < process.argv.length; i += 1) {
  const arg = process.argv[i];
  if (!arg.startsWith("--")) continue;
  const key = arg.slice(2);
  const next = process.argv[i + 1];
  if (!next || next.startsWith("--")) {
    args.set(key, true);
  } else {
    args.set(key, next);
    i += 1;
  }
}

const apiKey = process.env.ARK_API_KEY;
if (!apiKey) {
  console.error("Missing ARK_API_KEY. Export it before running this probe.");
  process.exit(1);
}

const mode = args.get("mode") || "text";
const model = args.get("model") || DEFAULT_MODEL;
const prompt =
  args.get("prompt") ||
  (mode === "multi"
    ? "将图1的服装换为图2的服装，保持人物姿态、背景和自然光影。"
    : "生成一张简洁的高端智能手表产品海报，纯色背景，商业摄影质感，画面中不要出现文字。");

const payload = {
  model,
  prompt,
  size: args.get("size") || "2K",
  response_format: "url",
  watermark: false,
};

if (args.get("format") !== "none") {
  payload.output_format = args.get("format") || "png";
}

if (mode === "multi") {
  payload.image = [
    "https://ark-project.tos-cn-beijing.volces.com/doc_image/seedream4_imagesToimage_1.png",
    "https://ark-project.tos-cn-beijing.volces.com/doc_image/seedream4_5_imagesToimage_2.png",
  ];
  payload.sequential_image_generation = "disabled";
}

const startedAt = Date.now();
const response = await fetch(ENDPOINT, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(payload),
});

const text = await response.text();
let body;
try {
  body = JSON.parse(text);
} catch {
  body = { raw: text };
}

const elapsedMs = Date.now() - startedAt;
const result = {
  ok: response.ok,
  status: response.status,
  elapsed_ms: elapsedMs,
  request: {
    endpoint: ENDPOINT,
    model,
    mode,
    prompt,
  },
  response: body,
};

const outDir = args.get("out") || "outputs/seedream-probe";
await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, "response.json"), JSON.stringify(result, null, 2));

const imageUrl = body?.data?.[0]?.url;
if (response.ok && imageUrl && !args.has("no-download")) {
  const imageResponse = await fetch(imageUrl);
  if (imageResponse.ok) {
    const extension = payload.output_format === "png" ? "png" : "jpg";
    const imageBytes = Buffer.from(await imageResponse.arrayBuffer());
    const imagePath = join(outDir, `result.${extension}`);
    await writeFile(imagePath, imageBytes);
    result.downloaded_image = imagePath;
    await writeFile(join(outDir, "response.json"), JSON.stringify(result, null, 2));
  }
}

console.log(JSON.stringify(result, null, 2));
