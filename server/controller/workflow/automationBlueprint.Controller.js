import AutomationBlueprint from "../../models/Workflow/automationBlueprint.model.js";
import WorkflowAnalysis from "../../models/Workflow/workflowAnalysis.model.js";
import WorkflowProject from "../../models/Workflow/workflowProject.model.js";
import WorkflowSimulation from "../../models/Workflow/workflowSimulation.model.js";
import automationBlueprintService from "../../services/automationBlueprint.service.js";

const automationBlueprintController = {
  add: async (req, res) => {
    try {
      const analysisFilter = { _id: req.body.analysisId, isDeleted: false };
      if (!req.user.isAdmin) analysisFilter.createdBy = req.user.id;
      const analysis = await WorkflowAnalysis.findOne(analysisFilter);
      if (!analysis) {
        return res.status(404).json({ message: "Workflow analysis not found" });
      }

      const project = await WorkflowProject.findOne({ _id: analysis.project, isDeleted: false });
      if (!project) {
        return res.status(404).json({ message: "Workflow project not found" });
      }

      let simulation = null;
      if (req.body.simulationId) {
        const simulationFilter = {
          _id: req.body.simulationId,
          analysis: analysis._id,
          isDeleted: false,
        };
        if (!req.user.isAdmin) simulationFilter.createdBy = req.user.id;
        simulation = await WorkflowSimulation.findOne(simulationFilter);
        if (!simulation) {
          return res.status(404).json({ message: "Workflow simulation not found" });
        }
      }

      const blueprint = await automationBlueprintService.create({
        analysis,
        simulation,
        project,
        userId: req.user.id,
      });
      await blueprint.populate([
        { path: "project", select: "name businessArea" },
        { path: "analysis", select: "summary" },
        { path: "simulation", select: "baseline proposed assumptions" },
        { path: "status", select: "status" },
        { path: "proposedNodes.nodeType", select: "name label" },
      ]);

      res.status(201).json({ message: "Automation blueprint created successfully", blueprint });
    } catch (error) {
      console.error("Add automation blueprint error:", error);
      res.status(error.statusCode || 500).json({
        message: error.statusCode ? error.message : "Server error creating automation blueprint",
        error: error.message,
      });
    }
  },

  update: async (req, res) => {
    try {
      const blueprint = await AutomationBlueprint.findOne({ _id: req.params.id, isDeleted: false });
      if (!blueprint) {
        return res.status(404).json({ message: "Automation blueprint not found" });
      }

      if (req.body.name !== undefined) blueprint.name = req.body.name;
      if (req.body.overview !== undefined) blueprint.overview = req.body.overview;
      blueprint.updatedBy = req.user.id;
      await blueprint.save();

      res.json({ message: "Automation blueprint updated successfully", blueprint });
    } catch (error) {
      console.error("Update automation blueprint error:", error);
      res.status(500).json({ message: "Server error updating automation blueprint", error: error.message });
    }
  },

  list: async (req, res) => {
    try {
      const { id } = req.params;
      const { projectId, analysisId, statusId, q, page = 1, limit = 20, sort = "-createdAt" } = req.query;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.min(Math.max(Number(limit) || 20, 1), 100);
      const filter = { isDeleted: false };

      if (!req.user.isAdmin) filter.createdBy = req.user.id;
      if (id) filter._id = id;
      if (projectId) filter.project = projectId;
      if (analysisId) filter.analysis = analysisId;
      if (statusId) filter.status = statusId;
      if (q) filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

      const populate = [
        { path: "project", select: "name businessArea" },
        { path: "analysis", select: "summary" },
        { path: "simulation", select: "baseline proposed assumptions" },
        { path: "status", select: "status" },
        { path: "proposedNodes.nodeType", select: "name label" },
      ];

      if (id) {
        const blueprint = await AutomationBlueprint.findOne(filter).populate(populate);
        if (!blueprint) {
          return res.status(404).json({ message: "Automation blueprint not found" });
        }
        return res.json({ message: "Automation blueprint fetched successfully", blueprint });
      }

      const [blueprints, total] = await Promise.all([
        AutomationBlueprint.find(filter)
          .populate(populate)
          .sort(sort)
          .skip((pageNumber - 1) * limitNumber)
          .limit(limitNumber),
        AutomationBlueprint.countDocuments(filter),
      ]);

      res.json({
        message: "Automation blueprints fetched successfully",
        blueprints,
        pagination: { page: pageNumber, limit: limitNumber, total },
      });
    } catch (error) {
      console.error("List automation blueprints error:", error);
      res.status(500).json({ message: "Server error fetching automation blueprints", error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const blueprint = await AutomationBlueprint.findOne({ _id: req.params.id, isDeleted: false });
      if (!blueprint) {
        return res.status(404).json({ message: "Automation blueprint not found" });
      }

      blueprint.isDeleted = true;
      blueprint.updatedBy = req.user.id;
      await blueprint.save();

      res.json({ message: "Automation blueprint deleted successfully" });
    } catch (error) {
      console.error("Delete automation blueprint error:", error);
      res.status(500).json({ message: "Server error deleting automation blueprint", error: error.message });
    }
  },
};

export default automationBlueprintController;
