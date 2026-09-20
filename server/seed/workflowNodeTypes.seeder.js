import WorkflowNodeType from "../models/Workflow/workflowNodeType.model.js";

const nodeTypes = [
  { name: "human-task", label: "Human task" },
  { name: "system-task", label: "System task" },
  { name: "manual-data-entry", label: "Manual data entry" },
  { name: "decision", label: "Decision" },
  { name: "wait", label: "Waiting period" },
  { name: "approval", label: "Approval" },
];

const seedWorkflowNodeTypes = async () => {
  for (const nodeType of nodeTypes) {
    await WorkflowNodeType.updateOne(
      { name: nodeType.name },
      { $setOnInsert: { ...nodeType, isDeleted: false } },
      { upsert: true }
    );
  }
};

export default seedWorkflowNodeTypes;
