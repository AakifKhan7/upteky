import WorkflowProject from "../../models/Workflow/workflowProject.model.js";

const workflowProjectController = {
  add: async (req, res) => {
    try {
      const project = await WorkflowProject.create({
        name: req.body.name,
        description: req.body.description,
        businessArea: req.body.businessArea,
        createdBy: req.user.id,
      });

      res.status(201).json({ message: "Workflow project created successfully", project });
    } catch (error) {
      console.error("Add workflow project error:", error);
      res.status(500).json({ message: "Server error creating workflow project", error: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const project = await WorkflowProject.findOne({ _id: req.params.id, isDeleted: false });
      if (!project) {
        return res.status(404).json({ message: "Workflow project not found" });
      }

      if (req.body.name !== undefined) project.name = req.body.name;
      if (req.body.description !== undefined) project.description = req.body.description;
      if (req.body.businessArea !== undefined) project.businessArea = req.body.businessArea;
      project.updatedBy = req.user.id;
      await project.save();

      res.json({ message: "Workflow project updated successfully", project });
    } catch (error) {
      console.error("Update workflow project error:", error);
      res.status(500).json({ message: "Server error updating workflow project", error: error.message });
    }
  },

  list: async (req, res) => {
    try {
      const { id } = req.params;
      const { q, businessArea, page = 1, limit = 20, sort = "-createdAt" } = req.query;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.min(Math.max(Number(limit) || 20, 1), 100);
      const filter = { isDeleted: false };

      if (!req.user.isAdmin) filter.createdBy = req.user.id;
      if (id) filter._id = id;
      if (businessArea) filter.businessArea = businessArea;
      if (q) filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

      if (id) {
        const project = await WorkflowProject.findOne(filter);
        if (!project) {
          return res.status(404).json({ message: "Workflow project not found" });
        }
        return res.json({ message: "Workflow project fetched successfully", project });
      }

      const [projects, total] = await Promise.all([
        WorkflowProject.find(filter)
          .sort(sort)
          .skip((pageNumber - 1) * limitNumber)
          .limit(limitNumber),
        WorkflowProject.countDocuments(filter),
      ]);

      res.json({
        message: "Workflow projects fetched successfully",
        projects,
        pagination: { page: pageNumber, limit: limitNumber, total },
      });
    } catch (error) {
      console.error("List workflow projects error:", error);
      res.status(500).json({ message: "Server error fetching workflow projects", error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const project = await WorkflowProject.findOne({ _id: req.params.id, isDeleted: false });
      if (!project) {
        return res.status(404).json({ message: "Workflow project not found" });
      }

      project.isDeleted = true;
      project.updatedBy = req.user.id;
      await project.save();

      res.json({ message: "Workflow project deleted successfully" });
    } catch (error) {
      console.error("Delete workflow project error:", error);
      res.status(500).json({ message: "Server error deleting workflow project", error: error.message });
    }
  },
};

export default workflowProjectController;
