import AutomationBlueprint from "../models/Workflow/automationBlueprint.model.js";
import aiClient from "./aiClient.service.js";
import statusHelper from "../helper/status.helper.js";
import workflowLookupHelper from "../helper/workflowLookup.helper.js";

const automationBlueprintService = {
  create: async ({ analysis, simulation, project, userId }) => {
    const response = await aiClient.post("/automation-blueprints", {
      project: { name: project.name, description: project.description || "" },
      analysis: {
        summary: analysis.summary,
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
        clarificationQuestions: analysis.clarificationQuestions || [],
      },
      simulation: simulation
        ? { assumptions: simulation.assumptions, baseline: simulation.baseline, proposed: simulation.proposed }
        : null,
    });

    const result = response.result;
    const nodeTypes = await workflowLookupHelper.getNodeTypeMap();
    const defaultType = nodeTypes.get("system-task");
    if (!defaultType) {
      throw new Error("Workflow node types have not been seeded");
    }

    return AutomationBlueprint.create({
      project: project._id,
      analysis: analysis._id,
      simulation: simulation?._id,
      status: await statusHelper.getStatusIdByName("draft", false),
      name: result.name,
      overview: result.overview,
      recommendations: result.recommendations || [],
      proposedNodes: (result.proposedNodes || []).map((node, index) => ({
        nodeKey: node.nodeKey || `proposed-${index + 1}`,
        title: node.title,
        actor: node.actor || "",
        application: node.application || "",
        durationMinutes: Number(node.durationMinutes || 0),
        manual: node.manual === true,
        nodeType: nodeTypes.get(workflowLookupHelper.normalizeName(node.nodeType)) || defaultType,
      })),
      proposedEdges: result.proposedEdges || [],
      implementationPhases: result.implementationPhases || [],
      createdBy: userId,
    });
  },
};

export default automationBlueprintService;
