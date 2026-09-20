import WorkflowArtifact from "../models/Workflow/workflowArtifact.model.js";

const workflowArtifactHelper = {
  getOwner: async (req) => {
    const artifact = await WorkflowArtifact.findOne({ _id: req.params.id, isDeleted: false }).select("createdBy");
    return artifact?.createdBy;
  },
};

export default workflowArtifactHelper;
