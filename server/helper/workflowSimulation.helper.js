import WorkflowSimulation from "../models/Workflow/workflowSimulation.model.js";

const workflowSimulationHelper = {
  getOwner: async (req) => {
    const simulation = await WorkflowSimulation.findOne({ _id: req.params.id, isDeleted: false }).select("createdBy");
    return simulation?.createdBy;
  },
};

export default workflowSimulationHelper;
