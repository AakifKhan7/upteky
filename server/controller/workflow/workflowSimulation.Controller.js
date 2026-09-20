import WorkflowAnalysis from "../../models/Workflow/workflowAnalysis.model.js";
import WorkflowSimulation from "../../models/Workflow/workflowSimulation.model.js";
import workflowSimulationService from "../../services/workflowSimulation.service.js";

const workflowSimulationController = {
  add: async (req, res) => {
    try {
      const analysisFilter = { _id: req.body.analysisId, isDeleted: false };
      if (!req.user.isAdmin) analysisFilter.createdBy = req.user.id;
      const analysis = await WorkflowAnalysis.findOne(analysisFilter);
      if (!analysis) {
        return res.status(404).json({ message: "Workflow analysis not found" });
      }

      const assumptions = {
        dailyItems: req.body.dailyItems,
        availableEmployees: req.body.availableEmployees,
        workingMinutesPerDay: req.body.workingMinutesPerDay,
      };
      const simulation = await workflowSimulationService.create({
        analysis,
        assumptions,
        userId: req.user.id,
      });
      await simulation.populate([
        { path: "project", select: "name" },
        { path: "analysis", select: "summary" },
        { path: "status", select: "status" },
      ]);

      res.status(201).json({ message: "Workflow simulation created successfully", simulation });
    } catch (error) {
      console.error("Add workflow simulation error:", error);
      res.status(error.statusCode || 500).json({
        message: error.statusCode ? error.message : "Server error creating workflow simulation",
        error: error.message,
      });
    }
  },

  update: async (req, res) => {
    try {
      const simulation = await WorkflowSimulation.findOne({ _id: req.params.id, isDeleted: false });
      if (!simulation) {
        return res.status(404).json({ message: "Workflow simulation not found" });
      }
      const analysis = await WorkflowAnalysis.findOne({ _id: simulation.analysis, isDeleted: false });
      if (!analysis) {
        return res.status(404).json({ message: "Workflow analysis not found" });
      }

      const assumptions = {
        dailyItems: req.body.dailyItems ?? simulation.assumptions.dailyItems,
        availableEmployees: req.body.availableEmployees ?? simulation.assumptions.availableEmployees,
        workingMinutesPerDay: req.body.workingMinutesPerDay ?? simulation.assumptions.workingMinutesPerDay,
      };
      const result = await workflowSimulationService.calculate({ analysis, assumptions });
      simulation.assumptions = assumptions;
      simulation.baseline = result.baseline;
      simulation.proposed = result.proposed;
      simulation.notes = result.notes || [];
      simulation.updatedBy = req.user.id;
      await simulation.save();

      res.json({ message: "Workflow simulation updated successfully", simulation });
    } catch (error) {
      console.error("Update workflow simulation error:", error);
      res.status(error.statusCode || 500).json({
        message: error.statusCode ? error.message : "Server error updating workflow simulation",
        error: error.message,
      });
    }
  },

  list: async (req, res) => {
    try {
      const { id } = req.params;
      const { projectId, analysisId, page = 1, limit = 20, sort = "-createdAt" } = req.query;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.min(Math.max(Number(limit) || 20, 1), 100);
      const filter = { isDeleted: false };

      if (!req.user.isAdmin) filter.createdBy = req.user.id;
      if (id) filter._id = id;
      if (projectId) filter.project = projectId;
      if (analysisId) filter.analysis = analysisId;

      const populate = [
        { path: "project", select: "name" },
        { path: "analysis", select: "summary" },
        { path: "status", select: "status" },
      ];

      if (id) {
        const simulation = await WorkflowSimulation.findOne(filter).populate(populate);
        if (!simulation) {
          return res.status(404).json({ message: "Workflow simulation not found" });
        }
        return res.json({ message: "Workflow simulation fetched successfully", simulation });
      }

      const [simulations, total] = await Promise.all([
        WorkflowSimulation.find(filter)
          .populate(populate)
          .sort(sort)
          .skip((pageNumber - 1) * limitNumber)
          .limit(limitNumber),
        WorkflowSimulation.countDocuments(filter),
      ]);

      res.json({
        message: "Workflow simulations fetched successfully",
        simulations,
        pagination: { page: pageNumber, limit: limitNumber, total },
      });
    } catch (error) {
      console.error("List workflow simulations error:", error);
      res.status(500).json({ message: "Server error fetching workflow simulations", error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const simulation = await WorkflowSimulation.findOne({ _id: req.params.id, isDeleted: false });
      if (!simulation) {
        return res.status(404).json({ message: "Workflow simulation not found" });
      }

      simulation.isDeleted = true;
      simulation.updatedBy = req.user.id;
      await simulation.save();

      res.json({ message: "Workflow simulation deleted successfully" });
    } catch (error) {
      console.error("Delete workflow simulation error:", error);
      res.status(500).json({ message: "Server error deleting workflow simulation", error: error.message });
    }
  },
};

export default workflowSimulationController;
