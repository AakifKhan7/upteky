import fs from "node:fs";
import Joi from "joi";

const objectId = Joi.string().hex().length(24);

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return res.status(400).json({
      message: error.details.map((detail) => detail.message).join(", "),
    });
  }

  req.body = value;
  next();
};

const exampleValidation = {
  add: Joi.object({
    name: Joi.string().trim().min(2).max(120).required(),
    description: Joi.string().trim().max(1000).allow(""),
  }),
  update: Joi.object({
    name: Joi.string().trim().min(2).max(120),
    description: Joi.string().trim().max(1000).allow(""),
  }).min(1),
};

const workflowProjectValidation = {
  add: Joi.object({
    name: Joi.string().trim().min(3).max(160).required(),
    description: Joi.string().trim().max(4000).allow(""),
    businessArea: Joi.string().trim().max(120).allow(""),
  }),
  update: Joi.object({
    name: Joi.string().trim().min(3).max(160),
    description: Joi.string().trim().max(4000).allow(""),
    businessArea: Joi.string().trim().max(120).allow(""),
  }).min(1),
};

const workflowArtifactValidation = {
  add: Joi.object({
    projectId: objectId.required(),
    notes: Joi.string().trim().max(10000).allow(""),
  }),
  update: Joi.object({
    notes: Joi.string().trim().max(10000).allow(""),
  }).min(1),
};

const workflowNodeValidation = Joi.object({
  nodeKey: Joi.string().trim().min(1).max(120).required(),
  title: Joi.string().trim().min(2).max(240).required(),
  description: Joi.string().trim().max(2000).allow(""),
  actor: Joi.string().trim().max(160).allow(""),
  application: Joi.string().trim().max(160).allow(""),
  durationMinutes: Joi.number().min(0).max(100000).required(),
  waitMinutes: Joi.number().min(0).max(100000).required(),
  manual: Joi.boolean().required(),
  nodeType: Joi.alternatives().try(objectId, Joi.string().trim().min(2).max(100)).required(),
  evidence: Joi.string().trim().max(2000).allow(""),
});

const workflowEdgeValidation = Joi.object({
  sourceNodeKey: Joi.string().trim().min(1).max(120).required(),
  targetNodeKey: Joi.string().trim().min(1).max(120).required(),
  condition: Joi.string().trim().max(500).allow(""),
});

const workflowAnalysisValidation = {
  add: Joi.object({
    projectId: objectId.required(),
    artifactIds: Joi.array().items(objectId).min(1).max(10).unique().required(),
  }),
  update: Joi.object({
    summary: Joi.string().trim().max(4000).allow(""),
    nodes: Joi.array().items(workflowNodeValidation).min(1).max(100),
    edges: Joi.array().items(workflowEdgeValidation).max(200),
    clarificationQuestions: Joi.array()
      .items(
        Joi.object({
          question: Joi.string().trim().min(2).max(1000).required(),
          answer: Joi.string().trim().max(4000).allow(""),
        })
      )
      .max(50),
  }).min(1),
};

const workflowSimulationValidation = {
  add: Joi.object({
    analysisId: objectId.required(),
    dailyItems: Joi.number().integer().min(1).max(100000).required(),
    availableEmployees: Joi.number().integer().min(1).max(10000).required(),
    workingMinutesPerDay: Joi.number().integer().min(60).max(1440).default(480),
  }),
  update: Joi.object({
    dailyItems: Joi.number().integer().min(1).max(100000),
    availableEmployees: Joi.number().integer().min(1).max(10000),
    workingMinutesPerDay: Joi.number().integer().min(60).max(1440),
  }).min(1),
};

const automationBlueprintValidation = {
  add: Joi.object({
    analysisId: objectId.required(),
    simulationId: objectId,
  }),
  update: Joi.object({
    name: Joi.string().trim().min(3).max(200),
    overview: Joi.string().trim().min(3).max(5000),
  }).min(1),
};

export {
  validate,
  exampleValidation,
  workflowProjectValidation,
  workflowArtifactValidation,
  workflowAnalysisValidation,
  workflowSimulationValidation,
  automationBlueprintValidation,
};
