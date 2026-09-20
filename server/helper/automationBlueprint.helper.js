import AutomationBlueprint from "../models/Workflow/automationBlueprint.model.js";

const automationBlueprintHelper = {
  getOwner: async (req) => {
    const blueprint = await AutomationBlueprint.findOne({ _id: req.params.id, isDeleted: false }).select("createdBy");
    return blueprint?.createdBy;
  },
};

export default automationBlueprintHelper;
