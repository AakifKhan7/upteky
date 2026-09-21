import mongoose from "mongoose";

const WorkflowNodeSchema = new mongoose.Schema(
  {
    nodeKey: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    actor: { type: String, trim: true },
    application: { type: String, trim: true },
    durationMinutes: { type: Number, default: 0, min: 0 },
    waitMinutes: { type: Number, default: 0, min: 0 },
    manual: { type: Boolean, default: true },
    nodeType: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowNodeType", required: true },
    evidence: { type: String, trim: true },
  },
  { _id: false }
);

const WorkflowEdgeSchema = new mongoose.Schema(
  {
    sourceNodeKey: { type: String, required: true, trim: true },
    targetNodeKey: { type: String, required: true, trim: true },
    condition: { type: String, trim: true },
  },
  { _id: false }
);

const WorkflowBottleneckSchema = new mongoose.Schema(
  {
    nodeKey: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    suggestedAutomation: { type: String, trim: true },
  },
  { _id: false }
);

const ClarificationQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, trim: true },
    verified: { type: Boolean, default: false },
    feedback: { type: String, trim: true },
    appliedNodeKey: { type: String, trim: true },
  },
  { _id: false }
);

const WorkflowAnalysisSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowProject", required: true },
    artifacts: [{ type: mongoose.Schema.Types.ObjectId, ref: "WorkflowArtifact", required: true }],
    status: { type: mongoose.Schema.Types.ObjectId, ref: "Status", required: true },
    summary: { type: String, trim: true },
    nodes: { type: [WorkflowNodeSchema], default: [] },
    edges: { type: [WorkflowEdgeSchema], default: [] },
    bottlenecks: { type: [WorkflowBottleneckSchema], default: [] },
    clarificationQuestions: { type: [ClarificationQuestionSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("WorkflowAnalysis", WorkflowAnalysisSchema);
