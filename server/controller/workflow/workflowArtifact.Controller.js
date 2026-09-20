import fs from "node:fs/promises";
import WorkflowArtifact from "../../models/Workflow/workflowArtifact.model.js";
import WorkflowProject from "../../models/Workflow/workflowProject.model.js";
import workflowArtifactService from "../../services/workflowArtifact.service.js";

const workflowArtifactController = {
  add: async (req, res) => {
    let artifact;
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Workflow artifact file is required" });
      }

      const projectFilter = { _id: req.body.projectId, isDeleted: false };
      if (!req.user.isAdmin) projectFilter.createdBy = req.user.id;
      const project = await WorkflowProject.findOne(projectFilter);
      if (!project) {
        await fs.unlink(req.file.path).catch(() => undefined);
        return res.status(404).json({ message: "Workflow project not found" });
      }

      const artifactType = await workflowArtifactService.getTypeForFile(req.file);
      artifact = await WorkflowArtifact.create({
        project: project._id,
        artifactType: artifactType._id,
        originalName: req.file.originalname,
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        storagePath: req.file.path,
        notes: req.body.notes,
        createdBy: req.user.id,
      });
      await artifact.populate("artifactType", "name label");

      res.status(201).json({ message: "Workflow artifact uploaded successfully", artifact });
    } catch (error) {
      if (!artifact && req.file?.path) await fs.unlink(req.file.path).catch(() => undefined);
      console.error("Add workflow artifact error:", error);
      res.status(error.statusCode || 500).json({
        message: error.statusCode ? error.message : "Server error uploading workflow artifact",
        error: error.message,
      });
    }
  },

  update: async (req, res) => {
    try {
      const artifact = await WorkflowArtifact.findOne({ _id: req.params.id, isDeleted: false });
      if (!artifact) {
        return res.status(404).json({ message: "Workflow artifact not found" });
      }

      if (req.body.notes !== undefined) artifact.notes = req.body.notes;
      artifact.updatedBy = req.user.id;
      await artifact.save();
      await artifact.populate("artifactType", "name label");

      res.json({ message: "Workflow artifact updated successfully", artifact });
    } catch (error) {
      console.error("Update workflow artifact error:", error);
      res.status(500).json({ message: "Server error updating workflow artifact", error: error.message });
    }
  },

  list: async (req, res) => {
    try {
      const { id } = req.params;
      const { projectId, typeId, q, page = 1, limit = 20, sort = "-createdAt" } = req.query;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.min(Math.max(Number(limit) || 20, 1), 100);
      const filter = { isDeleted: false };

      if (!req.user.isAdmin) filter.createdBy = req.user.id;
      if (id) filter._id = id;
      if (projectId) filter.project = projectId;
      if (typeId) filter.artifactType = typeId;
      if (q) filter.originalName = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

      if (id) {
        const artifact = await WorkflowArtifact.findOne(filter)
          .populate("project", "name")
          .populate("artifactType", "name label");
        if (!artifact) {
          return res.status(404).json({ message: "Workflow artifact not found" });
        }
        return res.json({ message: "Workflow artifact fetched successfully", artifact });
      }

      const [artifacts, total] = await Promise.all([
        WorkflowArtifact.find(filter)
          .populate("project", "name")
          .populate("artifactType", "name label")
          .sort(sort)
          .skip((pageNumber - 1) * limitNumber)
          .limit(limitNumber),
        WorkflowArtifact.countDocuments(filter),
      ]);

      res.json({
        message: "Workflow artifacts fetched successfully",
        artifacts,
        pagination: { page: pageNumber, limit: limitNumber, total },
      });
    } catch (error) {
      console.error("List workflow artifacts error:", error);
      res.status(500).json({ message: "Server error fetching workflow artifacts", error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const artifact = await WorkflowArtifact.findOne({ _id: req.params.id, isDeleted: false });
      if (!artifact) {
        return res.status(404).json({ message: "Workflow artifact not found" });
      }

      artifact.isDeleted = true;
      artifact.updatedBy = req.user.id;
      await artifact.save();

      res.json({ message: "Workflow artifact deleted successfully" });
    } catch (error) {
      console.error("Delete workflow artifact error:", error);
      res.status(500).json({ message: "Server error deleting workflow artifact", error: error.message });
    }
  },
};

export default workflowArtifactController;
