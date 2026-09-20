import WorkflowArtifactType from "../models/Workflow/workflowArtifactType.model.js";

const artifactTypes = [
  { name: "recording", label: "Workflow recording" },
  { name: "sop", label: "Standard operating procedure" },
  { name: "diagram", label: "Flowchart or ER diagram" },
  { name: "spreadsheet", label: "Spreadsheet or CSV" },
  { name: "image", label: "Screenshot or image" },
];

const seedWorkflowArtifactTypes = async () => {
  for (const artifactType of artifactTypes) {
    await WorkflowArtifactType.updateOne(
      { name: artifactType.name },
      { $setOnInsert: { ...artifactType, isDeleted: false } },
      { upsert: true }
    );
  }
};

export default seedWorkflowArtifactTypes;
