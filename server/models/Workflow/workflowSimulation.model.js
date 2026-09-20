import mongoose from "mongoose";

const SimulationMetricsSchema = new mongoose.Schema(
  {
    processingMinutes: { type: Number, required: true, min: 0 },
    waitingMinutes: { type: Number, required: true, min: 0 },
    handoffs: { type: Number, required: true, min: 0 },
    manualSteps: { type: Number, required: true, min: 0 },
    dailyCapacity: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const WorkflowSimulationSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowProject", required: true },
    analysis: { type: mongoose.Schema.Types.ObjectId, ref: "WorkflowAnalysis", required: true },
    status: { type: mongoose.Schema.Types.ObjectId, ref: "Status", required: true },
    assumptions: {
      dailyItems: { type: Number, required: true, min: 1 },
      availableEmployees: { type: Number, required: true, min: 1 },
      workingMinutesPerDay: { type: Number, required: true, min: 60 },
    },
    baseline: { type: SimulationMetricsSchema, required: true },
    proposed: { type: SimulationMetricsSchema, required: true },
    notes: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("WorkflowSimulation", WorkflowSimulationSchema);
