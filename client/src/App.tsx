import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight,
  Boxes,
  CirclePlus,
  Crosshair,
  GitBranch,
  ImagePlus,
  LayoutDashboard,
  Link2,
  ListOrdered,
  MousePointer2,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Undo2,
  WandSparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { officialSkills } from "./data/officialSkills";
import type { GenerationRun, SkillTemplate, TaskEdge, TaskMap, TaskNode, TaskNodeType } from "./types";

const STORAGE_KEY = "jimeng-agent-my-skills";
const RUNS_KEY = "jimeng-agent-runs";

const nodeLabels: Record<TaskNodeType, string> = {
  object: "对象",
  action: "动作",
  constraint: "约束",
  goal: "目标",
  skill: "skill",
  output: "结果",
};

function displayCategory(category: string) {
  if (category === "Official Skill" || category === "官方技能") return "官方 skill";
  if (category === "My Skill" || category === "我的技能") return "我的 skill";
  return category;
}

const edgeLabels: Record<NonNullable<TaskEdge["kind"]>, string> = {
  relation: "对象关系",
  constraint: "约束箭头",
  sequence: "执行流",
  reference: "参考关系",
};

const edgeDefaultLabels: Record<NonNullable<TaskEdge["kind"]>, string> = {
  relation: "作用于",
  constraint: "约束",
  sequence: "下一步",
  reference: "参考",
};

type GenerateResponse = {
  imageUrl: string;
  prompt: string;
  model: string;
  elapsedMs: number;
};

type FlowCardData = {
  node: TaskNode;
  selected: boolean;
};

type EdgeDraft = {
  source: string;
  target: string;
  label: string;
  kind: NonNullable<TaskEdge["kind"]>;
};

const nodeTools: Array<{
  type: TaskNodeType;
  icon: typeof CirclePlus;
  description: string;
  connects: string;
}> = [
  {
    type: "object",
    icon: ImagePlus,
    description: "承载用户上传的图片素材或视觉对象。",
    connects: "对象 -> 动作 / skill",
  },
  {
    type: "action",
    icon: WandSparkles,
    description: "描述要执行的图像操作或生成动作。",
    connects: "对象 -> 动作 -> 目标",
  },
  {
    type: "constraint",
    icon: ShieldCheck,
    description: "声明必须保留、禁止改变或优先满足的条件。",
    connects: "约束 -> 动作 / 目标",
  },
  {
    type: "goal",
    icon: Target,
    description: "定义最终结果和成功标准。",
    connects: "动作 / 约束 -> 目标",
  },
  {
    type: "skill",
    icon: Crosshair,
    description: "沉淀可复用的执行策略和业务经验。",
    connects: "skill -> 动作",
  },
  {
    type: "output",
    icon: MousePointer2,
    description: "展示生成结果和历史结果回看。",
    connects: "目标 -> 结果",
  },
];

const defaultEdgeDraft: EdgeDraft = {
  source: "",
  target: "",
  label: edgeDefaultLabels.relation,
  kind: "relation",
};

const arrowTools: Array<{
  kind: NonNullable<TaskEdge["kind"]>;
  icon: typeof Link2;
  description: string;
  connects: string;
}> = [
  {
    kind: "relation",
    icon: Link2,
    description: "定义对象如何参与动作。",
    connects: "对象 -> 动作",
  },
  {
    kind: "constraint",
    icon: ShieldCheck,
    description: "限制动作或结果必须遵守的规则。",
    connects: "约束 -> 动作 / 目标",
  },
  {
    kind: "sequence",
    icon: ListOrdered,
    description: "表达任务执行顺序或结果流向。",
    connects: "动作 -> 目标 -> 结果",
  },
  {
    kind: "reference",
    icon: GitBranch,
    description: "提供风格、策略或素材参考。",
    connects: "skill / 对象 -> 动作",
  },
];

function FlowCard({ data }: NodeProps<Node<FlowCardData>>) {
  return (
    <div className={`flow-card flow-card-${data.node.type} ${data.selected ? "is-selected" : ""}`}>
      <Handle id="target-left" type="target" position={Position.Left} className="flow-handle" />
      <Handle id="target-top" type="target" position={Position.Top} className="flow-handle flow-handle-top" />
      <Handle id="target-bottom" type="target" position={Position.Bottom} className="flow-handle flow-handle-bottom" />
      <div className="flow-card-header">
        <span className="flow-card-chip">{nodeLabels[data.node.type]}</span>
        <strong>{data.node.title}</strong>
      </div>
      {data.node.imageData ? (
        <img className="flow-card-image" src={data.node.imageData} alt={data.node.title} />
      ) : null}
      <p>{data.node.content}</p>
      <Handle id="source-right" type="source" position={Position.Right} className="flow-handle" />
      <Handle id="source-top" type="source" position={Position.Top} className="flow-handle flow-handle-top" />
      <Handle id="source-bottom" type="source" position={Position.Bottom} className="flow-handle flow-handle-bottom" />
    </div>
  );
}

const nodeTypes = { task: FlowCard };

function deepCloneSkill(skill: SkillTemplate): SkillTemplate {
  return JSON.parse(JSON.stringify(skill)) as SkillTemplate;
}

function deepCloneTaskMap(taskMap: TaskMap): TaskMap {
  return JSON.parse(JSON.stringify(taskMap)) as TaskMap;
}

function loadLocalSkills(): SkillTemplate[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored) as SkillTemplate[];
  } catch {
    return [];
  }
}

function loadRuns(): GenerationRun[] {
  const stored = localStorage.getItem(RUNS_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored) as GenerationRun[];
  } catch {
    return [];
  }
}

function summarizeTask(taskMap: TaskMap | null) {
  if (!taskMap) return "";
  const objectSummary = taskMap.nodes
    .filter((node) => node.type === "object")
    .map((node, index) => `图${index + 1}: ${node.title} - ${node.content}`)
    .join("\n");

  const edgeSummary = taskMap.edges
    .map((edge) => {
      const source = taskMap.nodes.find((node) => node.id === edge.source)?.title ?? edge.source;
      const target = taskMap.nodes.find((node) => node.id === edge.target)?.title ?? edge.target;
      return `${source} -> ${target}: ${edge.label}`;
    })
    .join("\n");

  return [
    "对象",
    objectSummary || "还没有对象节点",
    "关系",
    edgeSummary || "还没有关系箭头",
    "提示词节点",
    taskMap.nodes
      .filter((node) => node.type !== "object" && node.type !== "output")
      .map((node) => `${nodeLabels[node.type]}: ${node.content}`)
      .join("\n"),
  ].join("\n\n");
}

function buildFlowNodes(taskMap: TaskMap | null, activeNodeId: string | null): Node<FlowCardData>[] {
  if (!taskMap) return [];
  return taskMap.nodes.map((node) => ({
    id: node.id,
    type: "task",
    position: node.position,
    draggable: true,
    data: {
      node,
      selected: activeNodeId === node.id,
    },
  }));
}

function edgeColor(kind: TaskEdge["kind"]) {
  if (kind === "constraint") return "#ff9a57";
  if (kind === "reference") return "#b69cff";
  if (kind === "sequence") return "#5ee6a8";
  return "#d7e1ff";
}

function edgeHandles(edge: TaskEdge, taskMap: TaskMap) {
  const source = taskMap.nodes.find((node) => node.id === edge.source);
  const target = taskMap.nodes.find((node) => node.id === edge.target);

  if (source?.type === "skill" && target?.type === "action") {
    return { sourceHandle: "source-bottom", targetHandle: "target-top" };
  }

  if (source?.type === "constraint" && target?.type === "action") {
    return { sourceHandle: "source-top", targetHandle: "target-bottom" };
  }

  if (source?.type === "constraint" && target?.type === "goal") {
    return { sourceHandle: "source-right", targetHandle: "target-bottom" };
  }

  if (edge.kind === "sequence") {
    return { sourceHandle: "source-right", targetHandle: "target-left" };
  }

  if (edge.kind === "reference") {
    return { sourceHandle: "source-bottom", targetHandle: "target-top" };
  }

  return { sourceHandle: "source-right", targetHandle: "target-left" };
}

function buildFlowEdges(taskMap: TaskMap | null, activeEdgeId: string | null): Edge[] {
  if (!taskMap) return [];
  return taskMap.edges.map((edge) => {
    const handles = edgeHandles(edge, taskMap);
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: handles.sourceHandle,
      targetHandle: handles.targetHandle,
      label: edge.label,
      type: "smoothstep",
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 18,
        height: 18,
        color: edgeColor(edge.kind),
      },
      style: {
        stroke: edgeColor(edge.kind),
        strokeWidth: activeEdgeId === edge.id ? 3.2 : 2.2,
        strokeDasharray: edge.kind === "constraint" ? "5 5" : undefined,
      },
      labelBgPadding: [10, 5],
      labelBgBorderRadius: 999,
      labelBgStyle: {
        fill: activeEdgeId === edge.id ? "rgba(110, 231, 255, 0.18)" : "rgba(20, 23, 30, 0.92)",
        stroke: activeEdgeId === edge.id ? "rgba(110, 231, 255, 0.58)" : "rgba(255, 255, 255, 0.12)",
        strokeWidth: 1,
      },
      labelStyle: {
        fill: activeEdgeId === edge.id ? "#dffbff" : "rgba(255, 255, 255, 0.9)",
        fontSize: 12,
        fontWeight: 700,
      },
    };
  });
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

function lanePosition(type: TaskNodeType, index: number) {
  const lane: Record<TaskNodeType, { x: number; y: number; stepX?: number; stepY?: number }> = {
    object: { x: 40, y: 120, stepY: 172 },
    skill: { x: 350, y: 26, stepX: 260 },
    action: { x: 350, y: 220, stepY: 194 },
    constraint: { x: 350, y: 414, stepX: 260 },
    goal: { x: 640, y: 220, stepY: 194 },
    output: { x: 930, y: 220, stepY: 194 },
  };
  const config = lane[type];
  return {
    x: config.x + (config.stepX ?? 0) * index,
    y: config.y + (config.stepY ?? 0) * index,
  };
}

function autoLayoutTaskMap(taskMap: TaskMap): TaskMap {
  const typeCounts = new Map<TaskNodeType, number>();
  return {
    ...taskMap,
    nodes: taskMap.nodes.map((node) => {
      const count = typeCounts.get(node.type) ?? 0;
      typeCounts.set(node.type, count + 1);
      return {
        ...node,
        position: lanePosition(node.type, count),
      };
    }),
  };
}

function makeNode(type: TaskNodeType, x: number, y: number, order: number): TaskNode {
  const defaults: Record<TaskNodeType, string> = {
    object: "描述这个图片对象在任务中的角色，例如基础图、替换物、风格参考或局部素材。",
    action: "描述要执行的动作，例如局部替换、风格迁移、背景重绘或多图融合。",
    constraint: "描述必须遵守的限制，例如保留文字、保持光影、不要改变人物脸。",
    goal: "描述最终希望得到的结果，以及结果应该如何被判断为成功。",
    skill: "描述这个 skill 的执行策略，作为复用时保留的核心经验。",
    output: "生成结果会显示在这里。",
  };

  return {
    id: `${type}-${crypto.randomUUID()}`,
    type,
    title: `${nodeLabels[type]}${type === "object" ? ` ${order}` : ""}`.trim(),
    content: defaults[type],
    position: { x, y },
    order: type === "object" ? order : undefined,
  };
}

export function App() {
  const [mySkills, setMySkills] = useState<SkillTemplate[]>(() => loadLocalSkills());
  const [runs, setRuns] = useState<GenerationRun[]>(() => loadRuns());
  const [currentSkill, setCurrentSkill] = useState<SkillTemplate | null>(null);
  const [taskMap, setTaskMap] = useState<TaskMap | null>(null);
  const [undoStack, setUndoStack] = useState<TaskMap[]>([]);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [activeEdgeId, setActiveEdgeId] = useState<string | null>(null);
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node<FlowCardData>>([]);
  const [edgeDraft, setEdgeDraft] = useState<EdgeDraft>(defaultEdgeDraft);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mySkills));
  }, [mySkills]);

  useEffect(() => {
    localStorage.setItem(RUNS_KEY, JSON.stringify(runs));
  }, [runs]);

  const selectedNode = useMemo(
    () => taskMap?.nodes.find((node) => node.id === activeNodeId) ?? null,
    [taskMap, activeNodeId],
  );
  const selectedEdge = useMemo(
    () => taskMap?.edges.find((edge) => edge.id === activeEdgeId) ?? null,
    [taskMap, activeEdgeId],
  );

  const summary = useMemo(() => summarizeTask(taskMap), [taskMap]);
  const flowEdges = useMemo(() => buildFlowEdges(taskMap, activeEdgeId), [taskMap, activeEdgeId]);

  useEffect(() => {
    setFlowNodes(buildFlowNodes(taskMap, activeNodeId));
  }, [activeNodeId, taskMap, setFlowNodes]);

  const objectCount = taskMap?.nodes.filter((node) => node.type === "object").length ?? 0;

  const commitTaskMap = useCallback((updater: (current: TaskMap) => TaskMap) => {
    setTaskMap((current) => {
      if (!current) return current;
      const next = updater(current);
      if (next === current) return current;
      setUndoStack((stack) => [...stack.slice(-39), deepCloneTaskMap(current)]);
      return next;
    });
  }, []);

  const undoTaskMap = useCallback(() => {
    setUndoStack((stack) => {
      const previous = stack.at(-1);
      if (!previous) return stack;
      setTaskMap(previous);
      setActiveNodeId(null);
      setActiveEdgeId(null);
      return stack.slice(0, -1);
    });
  }, []);

  const openSkill = (skill: SkillTemplate) => {
    const cloned = deepCloneSkill(skill);
    setCurrentSkill(cloned);
    const initialTaskMap =
      cloned.category === "官方 skill" || cloned.category === "官方技能" || cloned.category === "Official Skill"
        ? autoLayoutTaskMap(cloned.templateTaskMap)
        : cloned.templateTaskMap;
    setTaskMap(initialTaskMap);
    setUndoStack([]);
    setActiveNodeId(initialTaskMap.nodes[0]?.id ?? null);
    setActiveEdgeId(null);
    setEdgeDraft({
      ...defaultEdgeDraft,
      source: initialTaskMap.nodes[0]?.id ?? "",
      target: initialTaskMap.nodes.find((node) => node.type === "action")?.id ?? "",
    });
    setError(null);
  };

  const updateNode = (nodeId: string, updater: (node: TaskNode) => TaskNode) => {
    commitTaskMap((current) => {
      return {
        ...current,
        nodes: current.nodes.map((node) => (node.id === nodeId ? updater(node) : node)),
      };
    });
  };

  const updateEdge = (edgeId: string, updater: (edge: TaskEdge) => TaskEdge) => {
    commitTaskMap((current) => {
      return {
        ...current,
        edges: current.edges.map((edge) => (edge.id === edgeId ? updater(edge) : edge)),
      };
    });
  };

  const updateNodePosition = (nodeId: string, x: number, y: number) => {
    updateNode(nodeId, (node) => ({ ...node, position: { x, y } }));
  };

  const addNode = (type: TaskNodeType) => {
    commitTaskMap((current) => {
      const count = current.nodes.filter((node) => node.type === type).length;
      const position = lanePosition(type, count);
      const newNode = makeNode(type, position.x, position.y, objectCount + 1);
      setActiveNodeId(newNode.id);
      setActiveEdgeId(null);
      return { ...current, nodes: [...current.nodes, newNode] };
    });
  };

  const autoLayout = () => {
    commitTaskMap((current) => autoLayoutTaskMap(current));
    setActiveNodeId(null);
    setActiveEdgeId(null);
  };

  const deleteActive = () => {
    commitTaskMap((current) => {
      if (activeNodeId) {
        return {
          ...current,
          nodes: current.nodes.filter((node) => node.id !== activeNodeId),
          edges: current.edges.filter((edge) => edge.source !== activeNodeId && edge.target !== activeNodeId),
        };
      }

      if (activeEdgeId) {
        return { ...current, edges: current.edges.filter((edge) => edge.id !== activeEdgeId) };
      }

      return current;
    });
    setActiveNodeId(null);
    setActiveEdgeId(null);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if (isEditingText) {
        return;
      }

      const isUndo = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !event.shiftKey;

      if (isUndo) {
        event.preventDefault();
        undoTaskMap();
        return;
      }

      if ((event.key !== "Delete" && event.key !== "Backspace") || (!activeNodeId && !activeEdgeId)) {
        return;
      }
      event.preventDefault();
      deleteActive();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeNodeId, activeEdgeId, undoTaskMap]);

  const addEdgeFromDraft = (draft = edgeDraft) => {
    if (!taskMap || !draft.source || !draft.target || draft.source === draft.target) return;
    const newEdge: TaskEdge = {
      id: `edge-${crypto.randomUUID()}`,
      source: draft.source,
      target: draft.target,
      label: draft.label || "作用于",
      kind: draft.kind,
    };
    commitTaskMap((current) => ({ ...current, edges: [...current.edges, newEdge] }));
    setActiveEdgeId(newEdge.id);
    setActiveNodeId(null);
  };

  const handleConnect = (connection: Connection) => {
    if (!connection.source || !connection.target) return;
    addEdgeFromDraft({
      source: connection.source,
      target: connection.target,
      label: edgeDraft.label || "作用于",
      kind: edgeDraft.kind,
    });
  };

  const handleImageUpload = async (nodeId: string, file: File) => {
    const imageData = await readFileAsDataUrl(file);
    updateNode(nodeId, (node) => ({
      ...node,
      imageData,
      imageName: file.name,
    }));
  };

  const generate = async () => {
    if (!taskMap) return;
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillName: currentSkill?.name ?? taskMap.name,
          taskMap,
        }),
      });

      const body = (await response.json()) as GenerateResponse | { error: string };
      if (!response.ok || "error" in body) {
        throw new Error("error" in body ? body.error : "生成失败");
      }

      updateNode("output", (node) => ({
        ...node,
        content: `最近一次生成已完成。模型：${body.model}，耗时：${Math.round(body.elapsedMs / 1000)}s。`,
        imageData: body.imageUrl,
        imageName: "seedream-output",
      }));

      setRuns((current) => [
        {
          id: crypto.randomUUID(),
          imageUrl: body.imageUrl,
          prompt: body.prompt,
          model: body.model,
          createdAt: new Date().toISOString(),
          elapsedMs: body.elapsedMs,
        },
        ...current,
      ]);
      setActiveNodeId("output");
      setActiveEdgeId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "生成失败");
    } finally {
      setIsGenerating(false);
    }
  };

  const saveAsMySkill = () => {
    if (!taskMap) return;
    const name = window.prompt("给这个 skill 起个名字", `${taskMap.name} - 我的版本`);
    if (!name) return;

    const saved: SkillTemplate = {
      id: crypto.randomUUID(),
      name,
      category: "我的 skill",
      summary: taskMap.description,
      requiredObjects: taskMap.nodes.filter((node) => node.type === "object").map((node) => node.title),
      templateTaskMap: taskMap,
    };

    setMySkills((current) => [saved, ...current]);
  };

  if (!taskMap) {
    return (
      <div className="market-shell">
        <aside className="market-rail">
          <div className="brand-mark">即梦智能体</div>
          <nav>
            <span className="rail-item is-active">skill 市场</span>
            <span className="rail-item">我的 skill</span>
            <span className="rail-item">生成历史</span>
          </nav>
        </aside>
        <main className="market-main">
          <section className="market-header">
            <div>
              <span className="eyebrow">智能创作工作流</span>
              <h1>选择一个 skill，打开它的任务图。</h1>
              <p>skill 市场提供业务起点，画布保留足够自由度，让团队把一次成功生成沉淀成可复用能力。</p>
            </div>
            <div className="market-search">
              <Sparkles size={18} />
              <span>{officialSkills.length + mySkills.length} 个 skill</span>
            </div>
          </section>

          <section className="market-grid">
            {[...officialSkills, ...mySkills].map((skill) => (
              <button key={skill.id} className="skill-card" onClick={() => openSkill(skill)}>
                <div className="skill-card-top">
                  <span>{displayCategory(skill.category)}</span>
                  <Boxes size={18} />
                </div>
                <h2>{skill.name}</h2>
                <p>{skill.summary}</p>
                <div className="pill-row">
                  {skill.requiredObjects.map((item) => (
                    <span key={item} className="pill">
                      {item}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="workspace-shell">
      <aside className="sidebar">
        <div className="sidebar-sticky">
          <div className="brand-mark">即梦智能体</div>
          <div className="sidebar-block compact">
            <span className="eyebrow">当前 skill</span>
            <h2>{currentSkill?.name ?? taskMap.name}</h2>
            <p>{currentSkill?.summary ?? taskMap.description}</p>
          </div>
        </div>

        <div className="sidebar-scroll">
          <div className="sidebar-block">
            <span className="eyebrow">添加节点</span>
            <div className="node-tool-grid" aria-label="添加思维导图节点">
              {nodeTools.map(({ type, icon: Icon, description, connects }) => (
                <button
                  key={type}
                  className={`node-tool node-tool-${type}`}
                  title={`${nodeLabels[type]}：${description} 可连接 ${connects}`}
                  onClick={() => addNode(type)}
                >
                  <Icon size={18} />
                  <span className="node-tool-copy">
                    <strong>{nodeLabels[type]}</strong>
                    <small>{description}</small>
                    <em>{connects}</em>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-block">
            <span className="eyebrow">连接工具</span>
            <div className="arrow-tool-grid" aria-label="选择要创建的箭头类型">
              {arrowTools.map(({ kind, icon: Icon, description, connects }) => (
                <button
                  key={kind}
                  className={`arrow-tool arrow-tool-${kind} ${edgeDraft.kind === kind ? "is-active" : ""}`}
                  title={`${edgeLabels[kind]}：${description} 可连接 ${connects}`}
                  onClick={() =>
                    setEdgeDraft((current) => ({
                      ...current,
                      kind,
                      label: edgeDefaultLabels[kind],
                    }))
                  }
                >
                  <Icon size={18} />
                  <span className="arrow-tool-copy">
                    <strong>{edgeLabels[kind]}</strong>
                    <small>{description}</small>
                    <em>{connects}</em>
                  </span>
                </button>
              ))}
            </div>
            <div className="active-arrow-hint">
              当前：{edgeLabels[edgeDraft.kind]}。从一个节点右侧连接点拖到另一个节点即可创建。
            </div>
          </div>

          <div className="sidebar-block compact">
            <span className="eyebrow">提示词结构</span>
            <pre className="summary-box">{summary}</pre>
          </div>
        </div>
      </aside>

      <main className="workspace-main">
        <header className="workspace-header">
          <div>
            <span className="eyebrow">任务图工作台</span>
            <h1>{taskMap.name}</h1>
          </div>
          <div className="header-actions">
            <button className="icon-button" title="返回市场" onClick={() => setTaskMap(null)}>
              <RotateCcw size={18} />
            </button>
            <button className="icon-button" title="撤回上一步" disabled={undoStack.length === 0} onClick={undoTaskMap}>
              <Undo2 size={18} />
            </button>
            <button className="icon-button" title="删除选中项" onClick={deleteActive}>
              <Trash2 size={18} />
            </button>
            <button className="ghost-button" onClick={autoLayout}>
              <LayoutDashboard size={16} />
              自动排布
            </button>
            <button className="ghost-button" onClick={saveAsMySkill}>
              <Save size={16} />
              保存 skill
            </button>
            <button className="primary-button" disabled={isGenerating} onClick={generate}>
              <Play size={16} />
              {isGenerating ? "生成中" : "开始生成"}
            </button>
          </div>
        </header>

        <section className="canvas-panel">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            fitView
            fitViewOptions={{ padding: 0.1 }}
            onConnect={handleConnect}
            connectionLineStyle={{
              stroke: edgeColor(edgeDraft.kind),
              strokeWidth: 2,
              strokeDasharray: edgeDraft.kind === "constraint" ? "5 5" : undefined,
            }}
            onNodeClick={(_, node) => {
              setActiveNodeId(node.id);
              setActiveEdgeId(null);
            }}
            onEdgeClick={(_, edge) => {
              setActiveEdgeId(edge.id);
              setActiveNodeId(null);
            }}
            onPaneClick={() => {
              setActiveNodeId(null);
              setActiveEdgeId(null);
            }}
            onNodeDragStop={(_, node) => updateNodePosition(node.id, node.position.x, node.position.y)}
          >
            <Controls />
            <Background gap={24} color="rgba(255,255,255,0.045)" />
          </ReactFlow>
        </section>
      </main>

      <aside className="inspector">
        {selectedNode ? (
          <>
            <div className="sidebar-block compact">
              <span className="eyebrow">节点编辑</span>
              <h2>{selectedNode.title}</h2>
              <p>{nodeLabels[selectedNode.type]}</p>
            </div>

            <div className="sidebar-block">
              <label className="field-label">
                标题
                <input
                  className="text-input"
                  value={selectedNode.title}
                  onChange={(event) =>
                    updateNode(selectedNode.id, (node) => ({ ...node, title: event.target.value }))
                  }
                />
              </label>
              <label className="field-label">
                内容描述
                <textarea
                  className="text-area"
                  value={selectedNode.content}
                  onChange={(event) =>
                    updateNode(selectedNode.id, (node) => ({ ...node, content: event.target.value }))
                  }
                />
              </label>
            </div>

            {selectedNode.type === "object" ? (
              <div className="sidebar-block">
                <label className="upload-panel">
                  <ImagePlus size={18} />
                  <span>{selectedNode.imageName ?? "上传对象图片"}</span>
                  <input
                    hidden
                    accept="image/*"
                    type="file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleImageUpload(selectedNode.id, file);
                    }}
                  />
                </label>
                {selectedNode.imageData ? (
                  <img className="inspector-image" src={selectedNode.imageData} alt={selectedNode.title} />
                ) : null}
              </div>
            ) : null}

            {selectedNode.type === "output" && selectedNode.imageData ? (
              <div className="sidebar-block">
                <img className="inspector-image" src={selectedNode.imageData} alt="结果预览" />
              </div>
            ) : null}
          </>
        ) : selectedEdge ? (
          <>
            <div className="sidebar-block compact">
              <span className="eyebrow">关系编辑</span>
              <h2>{selectedEdge.label || "未命名箭头"}</h2>
              <p>{edgeLabels[selectedEdge.kind ?? "relation"]}</p>
            </div>
            <div className="sidebar-block">
              <label className="field-label">
                关系类型
                <select
                  className="text-input"
                  value={selectedEdge.kind ?? "relation"}
                  onChange={(event) =>
                    updateEdge(selectedEdge.id, (edge) => ({
                      ...edge,
                      kind: event.target.value as NonNullable<TaskEdge["kind"]>,
                    }))
                  }
                >
                  {Object.entries(edgeLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                关系说明
                <input
                  className="text-input"
                  value={selectedEdge.label}
                  onChange={(event) =>
                    updateEdge(selectedEdge.id, (edge) => ({ ...edge, label: event.target.value }))
                  }
                />
              </label>
              <div className="edge-pair">
                <span>{taskMap.nodes.find((node) => node.id === selectedEdge.source)?.title}</span>
                <ArrowRight size={16} />
                <span>{taskMap.nodes.find((node) => node.id === selectedEdge.target)?.title}</span>
              </div>
            </div>
          </>
        ) : (
          <div className="empty-inspector">选择节点或箭头来编辑它。</div>
        )}

        {error ? <div className="error-banner">{error}</div> : null}

        <div className="sidebar-block compact">
          <span className="eyebrow">最近结果</span>
          <div className="run-list">
            {runs.slice(0, 3).map((run) => (
              <button
                key={run.id}
                className="run-card"
                onClick={() => {
                  updateNode("output", (node) => ({
                    ...node,
                    imageData: run.imageUrl,
                    content: `历史结果。模型：${run.model}，生成于 ${new Date(run.createdAt).toLocaleString("zh-CN")}`,
                  }));
                  setActiveNodeId("output");
                  setActiveEdgeId(null);
                }}
              >
                <img src={run.imageUrl} alt={run.model} />
                <div>
                  <strong>{run.model}</strong>
                  <span>{Math.round(run.elapsedMs / 1000)}s</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
