import path from "node:path";
import WorkflowArtifactType from "../models/Workflow/workflowArtifactType.model.js";

const getTypeName = (file) => {
  if (file.mimetype.startsWith("video/")) return "recording";
  if (file.mimetype === "application/pdf") return "sop";
  if (file.mimetype.startsWith("image/")) return "image";
  if ([".csv", ".xls", ".xlsx"].includes(path.extname(file.originalname).toLowerCase())) return "spreadsheet";
  return "diagram";
};

const workflowArtifactService = {
  getTypeForFile: async (file) => {
    const artifactType = await WorkflowArtifactType.findOne({
      name: getTypeName(file),
      isDeleted: false,
    });
    if (!artifactType) {
      const error = new Error("Workflow artifact types have not been seeded");
      error.statusCode = 500;
      throw error;
    }
    return artifactType;
  },
};

export default workflowArtifactService;
