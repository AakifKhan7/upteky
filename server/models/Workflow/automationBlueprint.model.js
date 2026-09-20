import mongoose from "mongoose";

const BlueprintNodeSchema = new mongoose.Schema(
  {
    nodeKey: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    actor: { type: String, trim: true },
    application: { type: String, trim: true },
    durationMinutes: { type: Number, default: 0, min: 0 },
    manual: { type: Boolean, default: false },
    nodeType: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowNodeType", required: true },
  },
  { _id: false }
);

const BlueprintEdgeSchema = new mongoose.Schema(
  {
    sourceNodeKey: { type: String, required: true, trim: true },
    targetNodeKey: { type: String, required: true, trim: true },
    condition: { type: String, trim: true },
  },
  { _id: false }
);

const RecommendationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    problem: { type: String, required: true, trim: true },
    solution: { type: String, required: true, trim: true },
    impact: { type: String, trim: true },
    integration: { type: String, trim: true },
    requiresHumanApproval: { type: Boolean, default: false },
  },
  { _id: false }
);

const ImplementationPhaseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    estimatedDays: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const AutomationBlueprintSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowProject", required: true },
    analysis: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowAnalysis", required: true },
    simulation: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowSimulation" },
    status: { type: mongoose.Schema.Types.ObjectId, ref: "Status", required: true },
    name: { type: String, required: true, trim: true },
    overview: { type: String, required: true, trim: true },
    recommendations: { type: [RecommendationSchema], default: [] },
    proposedNodes: { type: [BlueprintNodeSchema], default: [] },
    proposedEdges: { type: [BlueprintEdgeSchema], default: [] },
    implementationPhases: { type: [ImplementationPhaseSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("AutomationBlueprint", AutomationBlueprintSchema);
