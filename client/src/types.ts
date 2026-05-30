export type TaskNodeType =
  | "object"
  | "action"
  | "constraint"
  | "goal"
  | "skill"
  | "output";

export type TaskNode = {
  id: string;
  type: TaskNodeType;
  title: string;
  content: string;
  position: { x: number; y: number };
  order?: number;
  imageData?: string;
  imageName?: string;
};

export type TaskEdge = {
  id: string;
  source: string;
  target: string;
  label: string;
  kind?: "relation" | "constraint" | "sequence" | "reference";
};

export type TaskMap = {
  id: string;
  name: string;
  description: string;
  nodes: TaskNode[];
  edges: TaskEdge[];
};

export type SkillTemplate = {
  id: string;
  name: string;
  category: string;
  summary: string;
  requiredObjects: string[];
  templateTaskMap: TaskMap;
};

export type GenerationRun = {
  id: string;
  imageUrl: string;
  prompt: string;
  model: string;
  createdAt: string;
  elapsedMs: number;
};
