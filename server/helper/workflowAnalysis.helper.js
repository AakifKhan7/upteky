import WorkflowAnalysis from "../models/Workflow/workflowAnalysis.model.js";

const workflowAnalysisHelper = {
  getOwner: async (req) => {
    const analysis = await WorkflowAnalysis.findOne({ _id: req.params.id, isDeleted: false }).select("createdBy");
    return analysis?.createdBy;
  },
};

export default workflowAnalysisHelper;
