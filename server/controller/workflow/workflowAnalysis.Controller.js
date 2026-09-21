import WorkflowAnalysis from "../../models/Workflow/workflowAnalysis.model.js";
import WorkflowArtifact from "../../models/Workflow/workflowArtifact.model.js";
import WorkflowProject from "../../models/Workflow/workflowProject.model.js";
import statusHelper from "../../helper/status.helper.js";
import workflowAnalysisService from "../../services/workflowAnalysis.service.js";

const workflowAnalysisController = {
  add: async (req, res) => {
    try {
      const projectFilter = { _id: req.body.projectId, isDeleted: false };
      if (!req.user.isAdmin) projectFilter.createdBy = req.user.id;
      const project = await WorkflowProject.findOne(projectFilter);
      if (!project) {
        return res.status(404).json({ message: "Workflow project not found" });
      }

      const artifactFilter = {
        _id: { $in: req.body.artifactIds },
        project: project._id,
        isDeleted: false,
      };
      if (!req.user.isAdmin) artifactFilter.createdBy = req.user.id;
      const artifacts = await WorkflowArtifact.find(artifactFilter);
      if (artifacts.length !== req.body.artifactIds.length) {
        return res.status(404).json({ message: "One or more workflow artifacts were not found" });
      }

      const analysis = await workflowAnalysisService.create({ project, artifacts, userId: req.user.id });
      await analysis.populate([
        { path: "project", select: "name businessArea" },
        { path: "artifacts", select: "originalName mimeType notes" },
        { path: "status", select: "status" },
        { path: "nodes.nodeType", select: "name label" },
      ]);

      res.status(201).json({ message: "Workflow analysis created successfully", analysis });
    } catch (error) {
      console.error("Add workflow analysis error:", error);
      res.status(error.statusCode || 500).json({
        message: error.statusCode ? error.message : "Server error creating workflow analysis",
        error: error.message,
      });
    }
  },

  update: async (req, res) => {
    try {
      const analysis = await WorkflowAnalysis.findOne({ _id: req.params.id, isDeleted: false });
      if (!analysis) {
        return res.status(404).json({ message: "Workflow analysis not found" });
      }

      if (req.body.summary !== undefined) analysis.summary = req.body.summary;
      if (req.body.nodes !== undefined) {
        analysis.nodes = await workflowAnalysisService.mapNodes(req.body.nodes);
        if (req.body.edges !== undefined) {
          analysis.edges = req.body.edges;
        } else {
          analysis.edges = analysis.nodes.slice(0, -1).map((node, i) => ({
            sourceNodeKey: node.nodeKey,
            targetNodeKey: analysis.nodes[i + 1].nodeKey,
            condition: "",
          }));
        }
      } else if (req.body.edges !== undefined) {
        analysis.edges = req.body.edges;
      }

      if (req.body.clarificationQuestions !== undefined || req.body.nodes !== undefined) {
        const questionsToVerify = req.body.clarificationQuestions !== undefined
          ? req.body.clarificationQuestions
          : analysis.clarificationQuestions;

        const verification = await workflowAnalysisService.verifyReview({
          analysis,
          clarificationQuestions: questionsToVerify,
        });

        analysis.clarificationQuestions = verification.clarificationQuestions || questionsToVerify;
        if (Array.isArray(verification.bottlenecks)) {
          analysis.bottlenecks = verification.bottlenecks;
        }
      }
      const hasUnverifiedQuestions = (analysis.clarificationQuestions || []).some(
        (item) => !item.answer?.trim() || item.verified !== true
      );
      analysis.status = await statusHelper.getStatusIdByName(hasUnverifiedQuestions ? "needs-review" : "completed", false);
      analysis.updatedBy = req.user.id;
      await analysis.save();
      await analysis.populate([
        { path: "status", select: "status" },
        { path: "nodes.nodeType", select: "name label" },
        { path: "project", select: "name businessArea" },
        { path: "artifacts", select: "originalName mimeType notes" },
      ]);

      res.json({ message: "Workflow analysis updated successfully", analysis });
    } catch (error) {
      console.error("Update workflow analysis error:", error);
      res.status(500).json({ message: "Server error updating workflow analysis", error: error.message });
    }
  },

  list: async (req, res) => {
    try {
      const { id } = req.params;
      const { projectId, statusId, q, page = 1, limit = 20, sort = "-createdAt" } = req.query;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.min(Math.max(Number(limit) || 20, 1), 100);
      const filter = { isDeleted: false };

      if (!req.user.isAdmin) filter.createdBy = req.user.id;
      if (id) filter._id = id;
      if (projectId) filter.project = projectId;
      if (statusId) filter.status = statusId;
      if (q) filter.summary = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

      const populate = [
        { path: "project", select: "name businessArea" },
        { path: "artifacts", select: "originalName mimeType notes" },
        { path: "status", select: "status" },
        { path: "nodes.nodeType", select: "name label" },
      ];

      if (id) {
        const analysis = await WorkflowAnalysis.findOne(filter).populate(populate);
        if (!analysis) {
          return res.status(404).json({ message: "Workflow analysis not found" });
        }
        return res.json({ message: "Workflow analysis fetched successfully", analysis });
      }

      const [analyses, total] = await Promise.all([
        WorkflowAnalysis.find(filter)
          .populate(populate)
          .sort(sort)
          .skip((pageNumber - 1) * limitNumber)
          .limit(limitNumber),
        WorkflowAnalysis.countDocuments(filter),
      ]);

      res.json({
        message: "Workflow analyses fetched successfully",
        analyses,
        pagination: { page: pageNumber, limit: limitNumber, total },
      });
    } catch (error) {
      console.error("List workflow analyses error:", error);
      res.status(500).json({ message: "Server error fetching workflow analyses", error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const analysis = await WorkflowAnalysis.findOne({ _id: req.params.id, isDeleted: false });
      if (!analysis) {
        return res.status(404).json({ message: "Workflow analysis not found" });
      }

      analysis.isDeleted = true;
      analysis.updatedBy = req.user.id;
      await analysis.save();

      res.json({ message: "Workflow analysis deleted successfully" });
    } catch (error) {
      console.error("Delete workflow analysis error:", error);
      res.status(500).json({ message: "Server error deleting workflow analysis", error: error.message });
    }
  },
};

export default workflowAnalysisController;
