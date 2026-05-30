import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

type TaskNodeType = "object" | "action" | "constraint" | "goal" | "skill" | "output";

type TaskNode = {
  id: string;
  type: TaskNodeType;
  title: string;
  content: string;
  order?: number;
  imageData?: string;
};

type TaskMap = {
  id: string;
  name: string;
  description: string;
  nodes: TaskNode[];
  edges?: Array<{
    id: string;
    source: string;
    target: string;
    label: string;
    kind?: "relation" | "constraint" | "sequence" | "reference";
  }>;
};

type GenerateRequest = {
  skillName: string;
  taskMap: TaskMap;
};

type SeedreamResponse = {
  model: string;
  data: Array<{ url: string; size: string }>;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const clientDistPath = path.resolve(__dirname, "../../client/dist");
const MODEL_ID = process.env.SEEDREAM_MODEL_ID ?? "doubao-seedream-5-0-lite-260128";
const PORT = Number(process.env.PORT ?? 8787);

function compilePrompt(taskMap: TaskMap, skillName: string) {
  const getContent = (type: TaskNodeType) =>
    taskMap.nodes
      .filter((node) => node.type === type)
      .map((node) => node.content.trim())
      .filter(Boolean)
      .join("\n");

  const objects = taskMap.nodes
    .filter((node) => node.type === "object" && node.imageData)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (objects.length === 0) {
    throw new Error("至少上传一张对象图片才能生成。");
  }

  const objectSection = objects
    .map(
      (node, index) =>
        `图${index + 1}（${node.title}）: ${node.content.trim() || "按节点标题理解此对象的角色。"}`
    )
    .join("\n");

  const nodeNameById = new Map(taskMap.nodes.map((node) => [node.id, `${node.title}（${node.type}）`]));
  const relationSection = (taskMap.edges ?? [])
    .map((edge) => {
      const source = nodeNameById.get(edge.source) ?? edge.source;
      const target = nodeNameById.get(edge.target) ?? edge.target;
      const kind = edge.kind ?? "relation";
      return `${source} -> ${target} | ${kind}: ${edge.label || "按节点关系理解"}`;
    })
    .join("\n");

  const prompt = [
    `你正在执行一个可复用的视觉技能：${skillName}。`,
    "请综合使用输入图片和文字要求完成图像编辑或生成。",
    objectSection,
    relationSection ? `任务图关系：\n${relationSection}` : "",
    `动作要求：${getContent("action") || "根据对象关系完成核心视觉操作。"}`,
    `约束要求：${getContent("constraint") || "尽量保持主体与场景的自然一致性。"}`,
    `目标要求：${getContent("goal") || taskMap.description}`,
    `技能策略：${getContent("skill") || "以商业视觉完成度为第一优先级。"}`,
    "最终结果必须自然、可信、精致，不要出现生硬贴图、破损边缘、错位透视或多余物体。",
  ].join("\n\n");

  return {
    prompt,
    images: objects.map((node) => node.imageData as string),
  };
}

async function callSeedream(prompt: string, images: string[]) {
  const apiKey = process.env.ARK_API_KEY;
  if (!apiKey) {
    throw new Error("服务端缺少 ARK_API_KEY，请先在根目录 .env 中配置。");
  }

  const startedAt = Date.now();
  const payload = {
    model: MODEL_ID,
    prompt,
    image: images,
    size: "2K",
    response_format: "url",
    watermark: false,
  };

  const response = await fetch("https://ark.cn-beijing.volces.com/api/v3/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  const body = JSON.parse(rawText) as SeedreamResponse & {
    error?: { message?: string };
  };

  if (!response.ok || !body.data?.[0]?.url) {
    throw new Error(body.error?.message ?? "Seedream 返回了一个无效响应。");
  }

  return {
    imageUrl: body.data[0].url,
    model: body.model,
    elapsedMs: Date.now() - startedAt,
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: MODEL_ID });
});

app.post("/api/generate", async (req, res) => {
  try {
    const body = req.body as GenerateRequest;
    const { prompt, images } = compilePrompt(body.taskMap, body.skillName);
    const result = await callSeedream(prompt, images);
    res.json({
      imageUrl: result.imageUrl,
      prompt,
      model: result.model,
      elapsedMs: result.elapsedMs,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "生成失败";
    res.status(400).json({ error: message });
  }
});

app.use(express.static(clientDistPath));
app.get(/^(?!\/api).*/, (_req, res) => {
  res.sendFile(path.join(clientDistPath, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Jimeng Agent server listening on http://localhost:${PORT}`);
});
