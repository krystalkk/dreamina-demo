import type { SkillTemplate } from "../types";

export const officialSkills: SkillTemplate[] = [
  {
    id: "poster-subject-replace",
    name: "商品海报主体替换",
    category: "官方 skill",
    summary:
      "把新商品无缝替换进已有商业海报，保留原有版式、氛围和光影。",
    requiredObjects: ["基础海报", "替换商品"],
    templateTaskMap: {
      id: "task-poster-subject-replace",
      name: "商品海报主体替换",
      description: "用新商品替换现有海报中的核心商品主体。",
      nodes: [
        {
          id: "object-a",
          type: "object",
          title: "基础海报",
          content: "基础海报。识别画面中的原始商品主体，并尽量保留背景、文案与构图。",
          position: { x: 40, y: 120 },
          order: 1,
        },
        {
          id: "object-b",
          type: "object",
          title: "替换商品",
          content: "替换商品。优先保留商品主体外观、材质和关键设计特征，不参考原图背景。",
          position: { x: 40, y: 292 },
          order: 2,
        },
        {
          id: "action",
          type: "action",
          title: "替换动作",
          content:
            "将替换商品自然替换到基础海报中原商品的位置，处理好透视、尺度与阴影融合，避免生硬拼贴感。",
          position: { x: 350, y: 220 },
        },
        {
          id: "constraint",
          type: "constraint",
          title: "保留约束",
          content:
            "保留原海报的版式、文案、背景和主视觉节奏；允许对局部高光与反射做必要微调，但不要重写整张海报。",
          position: { x: 350, y: 414 },
        },
        {
          id: "goal",
          type: "goal",
          title: "生成目标",
          content:
            "生成一张看起来像原品牌海报自然改款后的新商品海报，整体质感高级、商业化、可信。",
          position: { x: 640, y: 220 },
        },
        {
          id: "skill",
          type: "skill",
          title: "执行策略",
          content:
            "遵循商品主体替换 skill：先识别原主体，再替换新主体，最后统一光影、质感和商业视觉完成度。",
          position: { x: 350, y: 26 },
        },
        {
          id: "output",
          type: "output",
          title: "生成结果",
          content: "生成结果会显示在这里，你可以在不满意时回到任意节点继续微调。",
          position: { x: 930, y: 220 },
        },
      ],
      edges: [
        { id: "e1", source: "object-a", target: "action", label: "提供基础画面", kind: "relation" },
        { id: "e2", source: "object-b", target: "action", label: "提供替换主体", kind: "relation" },
        { id: "e3", source: "skill", target: "action", label: "定义执行策略", kind: "reference" },
        { id: "e4", source: "constraint", target: "action", label: "限制执行方式", kind: "constraint" },
        { id: "e5", source: "action", target: "goal", label: "指向目标", kind: "sequence" },
        { id: "e6", source: "goal", target: "output", label: "输出结果", kind: "sequence" },
      ],
    },
  },
  {
    id: "poster-selling-point-amplify",
    name: "商品卖点视觉强化",
    category: "官方 skill",
    summary: "把商品卖点转化成更直观的商业视觉，让主图更有点击欲和记忆点。",
    requiredObjects: ["商品主图", "卖点参考"],
    templateTaskMap: {
      id: "task-poster-selling-point-amplify",
      name: "商品卖点视觉强化",
      description: "围绕商品核心卖点强化画面表达，但不改变商品真实外观。",
      nodes: [
        {
          id: "selling-object-a",
          type: "object",
          title: "商品主图",
          content: "需要被强化表达的商品图片。保留商品主体、包装、标识、材质和关键外观特征。",
          position: { x: 40, y: 120 },
          order: 1,
        },
        {
          id: "selling-object-b",
          type: "object",
          title: "卖点参考",
          content:
            "卖点或视觉参考。可以是功效图、材质图、竞品风格图，也可以用文字描述核心卖点，例如防水、降噪、补水、长续航。",
          position: { x: 40, y: 292 },
          order: 2,
        },
        {
          id: "selling-skill",
          type: "skill",
          title: "卖点转译策略",
          content:
            "先识别商品真实特征，再把卖点转译为可感知的视觉符号，例如水珠、光效、隔绝声波、能量环、材质微距或使用前后对比。",
          position: { x: 350, y: 26 },
        },
        {
          id: "selling-action",
          type: "action",
          title: "强化动作",
          content:
            "围绕核心卖点重构商品周围的视觉氛围，强化功效感、材质感和商业冲击力，让商品仍是画面第一主角。",
          position: { x: 350, y: 220 },
        },
        {
          id: "selling-constraint",
          type: "constraint",
          title: "真实性约束",
          content:
            "不要改变商品外观、包装文字、品牌标识和核心结构；卖点表达要服务商品，不要喧宾夺主，不要生成虚假功能暗示。",
          position: { x: 350, y: 414 },
        },
        {
          id: "selling-goal",
          type: "goal",
          title: "投放目标",
          content:
            "生成一张适合电商首图或信息流投放的商品海报，卖点一眼可读，画面更高级、更清晰、更有点击欲。",
          position: { x: 640, y: 220 },
        },
        {
          id: "selling-output",
          type: "output",
          title: "生成结果",
          content: "生成结果会显示在这里，你可以继续调整卖点、约束或视觉策略。",
          position: { x: 930, y: 220 },
        },
      ],
      edges: [
        { id: "selling-e1", source: "selling-object-a", target: "selling-action", label: "提供商品主体", kind: "relation" },
        { id: "selling-e2", source: "selling-object-b", target: "selling-action", label: "提供卖点线索", kind: "reference" },
        { id: "selling-e3", source: "selling-skill", target: "selling-action", label: "转译卖点表达", kind: "reference" },
        { id: "selling-e4", source: "selling-constraint", target: "selling-action", label: "限制强化边界", kind: "constraint" },
        { id: "selling-e5", source: "selling-constraint", target: "selling-goal", label: "校准投放可信度", kind: "constraint" },
        { id: "selling-e6", source: "selling-action", target: "selling-goal", label: "达成投放目标", kind: "sequence" },
        { id: "selling-e7", source: "selling-goal", target: "selling-output", label: "输出强化海报", kind: "sequence" },
      ],
    },
  },
  {
    id: "poster-scene-compose",
    name: "商品场景化海报生成",
    category: "官方 skill",
    summary: "把白底商品或单品图放入消费场景，生成适合电商投放的场景海报。",
    requiredObjects: ["商品图", "场景参考", "人群参考"],
    templateTaskMap: {
      id: "task-poster-scene-compose",
      name: "商品场景化海报生成",
      description: "基于商品、场景和目标人群生成完整电商场景海报。",
      nodes: [
        {
          id: "scene-object-a",
          type: "object",
          title: "商品图",
          content: "需要进入场景的商品。优先保留商品比例、包装、材质、Logo 和关键识别特征。",
          position: { x: 40, y: 120 },
          order: 1,
        },
        {
          id: "scene-object-b",
          type: "object",
          title: "场景参考",
          content:
            "目标场景或氛围参考，例如浴室、露营、办公桌、节日礼盒、夏日户外、科技感空间或小红书生活方式场景。",
          position: { x: 40, y: 292 },
          order: 2,
        },
        {
          id: "scene-object-c",
          type: "object",
          title: "人群参考",
          content:
            "目标用户或使用情境参考，例如年轻女性、户外人群、通勤白领、母婴家庭、运动达人，也可以上传 moodboard。",
          position: { x: 40, y: 464 },
          order: 3,
        },
        {
          id: "scene-skill",
          type: "skill",
          title: "场景构图策略",
          content:
            "先判断商品适合的使用场景，再建立前景、中景、背景层次，让商品位于视觉中心，并通过光影和道具强化真实使用感。",
          position: { x: 350, y: 26 },
        },
        {
          id: "scene-action",
          type: "action",
          title: "场景融合动作",
          content:
            "将商品自然放入目标消费场景，补全合理背景、道具、光影和空间关系，使商品像真实拍摄在该场景中。",
          position: { x: 350, y: 220 },
        },
        {
          id: "scene-constraint",
          type: "constraint",
          title: "投放约束",
          content:
            "商品必须清晰可见，不能被遮挡；不要改变商品包装文字和结构；场景要服务转化，不要让背景抢走注意力。",
          position: { x: 350, y: 414 },
        },
        {
          id: "scene-goal",
          type: "goal",
          title: "成片目标",
          content:
            "生成一张可用于电商详情页、信息流或社媒种草的场景海报，商品真实可信，场景有代入感，整体具备商业完成度。",
          position: { x: 640, y: 220 },
        },
        {
          id: "scene-output",
          type: "output",
          title: "生成结果",
          content: "生成结果会显示在这里，你可以继续替换场景、人群或调整投放约束。",
          position: { x: 930, y: 220 },
        },
      ],
      edges: [
        { id: "scene-e1", source: "scene-object-a", target: "scene-action", label: "提供商品主体", kind: "relation" },
        { id: "scene-e2", source: "scene-object-b", target: "scene-action", label: "提供场景方向", kind: "reference" },
        { id: "scene-e3", source: "scene-object-c", target: "scene-action", label: "定义目标人群", kind: "reference" },
        { id: "scene-e4", source: "scene-skill", target: "scene-action", label: "定义构图策略", kind: "reference" },
        { id: "scene-e5", source: "scene-constraint", target: "scene-action", label: "约束融合方式", kind: "constraint" },
        { id: "scene-e6", source: "scene-constraint", target: "scene-goal", label: "保证投放清晰度", kind: "constraint" },
        { id: "scene-e7", source: "scene-action", target: "scene-goal", label: "生成场景海报", kind: "sequence" },
        { id: "scene-e8", source: "scene-goal", target: "scene-output", label: "输出成片", kind: "sequence" },
      ],
    },
  },
];
