import WorkflowArtifactType from "../models/Workflow/workflowArtifactType.model.js";
import WorkflowNodeType from "../models/Workflow/workflowNodeType.model.js";

const normalizeName = (value) => String(value || "").trim().toLowerCase();

const workflowLookupHelper = {
  getArtifactTypeMap: async () => {
    const types = await WorkflowArtifactType.find({ isDeleted: false });
    return new Map(types.map((type) => [type.name, type._id]));
  },

  getNodeTypeMap: async () => {
    const types = await WorkflowNodeType.find({ isDeleted: false });
    return new Map(types.map((type) => [type.name, type._id]));
  },

  normalizeName,
};

export default workflowLookupHelper;
