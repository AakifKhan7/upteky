import WorkflowProject from "../models/Workflow/workflowProject.model.js";

const workflowProjectHelper = {
  getOwner: async (req) => {
    const project = await WorkflowProject.findOne({ _id: req.params.id, isDeleted: false }).select("createdBy");
    return project?.createdBy;
  },
};

export default workflowProjectHelper;
