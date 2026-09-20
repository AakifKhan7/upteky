import WorkflowSimulation from "../models/Workflow/workflowSimulation.model.js";
import aiClient from "./aiClient.service.js";
import statusHelper from "../helper/status.helper.js";

const workflowSimulationService = {
  calculate: async ({ analysis, assumptions }) => {
    const response = await aiClient.post("/workflow-simulations", {
      nodes: analysis.nodes.map((node) => ({
        nodeKey: node.nodeKey,
        title: node.title,
        actor: node.actor,
        application: node.application,
        durationMinutes: node.durationMinutes,
        waitMinutes: node.waitMinutes,
        manual: node.manual,
      })),
      edges: analysis.edges,
      bottlenecks: analysis.bottlenecks,
      assumptions,
    });

    return response.result;
  },

  create: async ({ analysis, assumptions, userId }) => {
    const result = await workflowSimulationService.calculate({ analysis, assumptions });

    return WorkflowSimulation.create({
      project: analysis.project,
      analysis: analysis._id,
      status: await statusHelper.getStatusIdByName("completed", false),
      assumptions,
      baseline: result.baseline,
      proposed: result.proposed,
      notes: result.notes || [],
      createdBy: userId,
    });
  },
};

export default workflowSimulationService;
