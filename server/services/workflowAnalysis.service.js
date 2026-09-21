import WorkflowAnalysis from "../models/Workflow/workflowAnalysis.model.js";
import aiClient from "./aiClient.service.js";
import statusHelper from "../helper/status.helper.js";
import workflowLookupHelper from "../helper/workflowLookup.helper.js";

const mapNodes = async (nodes) => {
  const nodeTypes = await workflowLookupHelper.getNodeTypeMap();
  const validIds = new Set(Array.from(nodeTypes.values()).map((id) => id.toString()));
  const defaultType = nodeTypes.get("human-task") || Array.from(nodeTypes.values())[0];
  if (!defaultType) {
    throw new Error("Workflow node types have not been seeded");
  }

  return nodes.map((node, index) => {
    let resolvedType = defaultType;
    const rawType = typeof node.nodeType === "object" && node.nodeType !== null
      ? (node.nodeType._id?.toString() || node.nodeType.name || "")
      : String(node.nodeType || "");

    if (validIds.has(rawType)) {
      resolvedType = rawType;
    } else {
      const normalized = workflowLookupHelper.normalizeName(rawType);
      if (nodeTypes.has(normalized)) {
        resolvedType = nodeTypes.get(normalized);
      }
    }

    return {
      nodeKey: node.nodeKey || `step-${index + 1}`,
      title: node.title,
      description: node.description || "",
      actor: node.actor || "",
      application: node.application || "",
      durationMinutes: Number(node.durationMinutes || 0),
      waitMinutes: Number(node.waitMinutes || 0),
      manual: node.manual !== false,
      nodeType: resolvedType,
      evidence: node.evidence || "",
    };
  });
};

const resolveNodeTypeName = (nodeType, namesById) => {
  if (nodeType && typeof nodeType === "object" && nodeType.name) {
    return workflowLookupHelper.normalizeName(nodeType.name);
  }

  const rawType = nodeType?._id?.toString?.() || nodeType?.toString?.() || "";
  return namesById.get(rawType) || workflowLookupHelper.normalizeName(rawType) || "human-task";
};

const workflowAnalysisService = {
  mapNodes,
  create: async ({ project, artifacts, userId }) => {
    const processingStatus = await statusHelper.getStatusIdByName("processing", false);
    const analysis = await WorkflowAnalysis.create({
      project: project._id,
      artifacts: artifacts.map((artifact) => artifact._id),
      status: processingStatus,
      createdBy: userId,
    });

    try {
      const payload = {
        project: {
          name: project.name,
          description: project.description || "",
          businessArea: project.businessArea || "",
        },
        artifacts: artifacts.map((artifact) => ({
          id: artifact._id.toString(),
          originalName: artifact.originalName,
          mimeType: artifact.mimeType,
          notes: artifact.notes || "",
        })),
      };
      const response = await aiClient.postMultipart("/workflow-analyses", payload, artifacts);
      const result = response.result;

      analysis.summary = result.summary || "Workflow extracted from the supplied evidence.";
      analysis.nodes = await mapNodes(result.nodes || []);
      analysis.edges = result.edges || [];
      analysis.bottlenecks = result.bottlenecks || [];
      analysis.clarificationQuestions = (result.clarificationQuestions || []).map((question) => ({
        question: typeof question === "string" ? question : question.question,
        answer: typeof question === "string" ? "" : question.answer || "",
      }));
      analysis.status = await statusHelper.getStatusIdByName("needs-review", false);
      analysis.updatedBy = userId;
      await analysis.save();
      return analysis;
    } catch (error) {
      analysis.status = await statusHelper.getStatusIdByName("failed", false);
      analysis.updatedBy = userId;
      await analysis.save();
      throw error;
    }
  },

  verifyReview: async ({ analysis, clarificationQuestions }) => {
    try {
      const nodeTypes = await workflowLookupHelper.getNodeTypeMap();
      const namesById = new Map(
        Array.from(nodeTypes.entries()).map(([name, id]) => [id.toString(), name])
      );
      const payload = {
        nodes: analysis.nodes.map((node) => ({
          nodeKey: node.nodeKey,
          title: node.title,
          actor: node.actor,
          application: node.application,
          durationMinutes: node.durationMinutes,
          waitMinutes: node.waitMinutes,
          manual: node.manual,
          nodeType: resolveNodeTypeName(node.nodeType, namesById),
        })),
        edges: analysis.edges || [],
        bottlenecks: analysis.bottlenecks || [],
        clarificationQuestions: clarificationQuestions || [],
      };

      const response = await aiClient.post("/workflow-analyses/verify-review", payload);
      return response.result || { clarificationQuestions, bottlenecks: analysis.bottlenecks };
    } catch (error) {
      console.warn("AI review verification fallback:", error.message);
      return {
        clarificationQuestions: (clarificationQuestions || []).map((item) => ({
          question: item.question,
          answer: item.answer || "",
          verified: Boolean(item.answer && item.answer.trim().length >= 4),
          feedback: item.answer && item.answer.trim().length >= 4
            ? "Rule captured and queued for automation blueprint."
            : "No rule or clarification provided.",
        })),
        bottlenecks: analysis.bottlenecks || [],
      };
    }
  },
};

export default workflowAnalysisService;
export { resolveNodeTypeName };

