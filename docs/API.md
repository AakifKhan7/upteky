# FlowTwin API Guide

## Conventions

- Base URL: `http://localhost:5000/api`
- Protected routes require `Authorization: Bearer <token>`.
- Every JSON response contains a `message` field.
- Collection endpoints support `page`, `limit`, and `sort` where applicable.
- Domain deletion is soft deletion.
- Unless the authenticated account is an admin, every collection is scoped to its owner.

## Authentication

The existing authentication API remains authoritative:

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`
- `PUT /auth/me`

## Workflow projects

### Create

`POST /workflow-projects`

```json
{
  "name": "Order to quotation",
  "businessArea": "Sales operations",
  "description": "A customer request is copied from WhatsApp to Excel before availability and approval checks."
}
```

### Read

- `GET /workflow-projects`
- `GET /workflow-projects/:id`

Collection filters: `q`, `businessArea`, `page`, `limit`, `sort`.

### Update and delete

- `PUT /workflow-projects/:id`
- `DELETE /workflow-projects/:id`

## Workflow artifacts

### Upload

`POST /workflow-artifacts` uses `multipart/form-data`:

| Field | Type | Required |
| --- | --- | --- |
| `projectId` | MongoDB ObjectId | yes |
| `file` | binary | yes |
| `notes` | text | no |

Supported evidence: MP4, WebM, PDF, CSV, XLS, XLSX, PNG, and JPEG. The default maximum file size is 25 MB.

### Read, update, and delete

- `GET /workflow-artifacts?projectId=:projectId`
- `GET /workflow-artifacts/:id`
- `PUT /workflow-artifacts/:id` with `{ "notes": "..." }`
- `DELETE /workflow-artifacts/:id`

## Workflow analyses

### Create

`POST /workflow-analyses`

```json
{
  "projectId": "66f000000000000000000001",
  "artifactIds": ["66f000000000000000000002"]
}
```

The response contains a populated project, artifacts, status, node types, graph edges, bottlenecks, and clarification questions.

### Review update

`PUT /workflow-analyses/:id`

The simplest review request updates clarification answers:

```json
{
  "clarificationQuestions": [
    {
      "question": "Which step requires manager approval?",
      "answer": "Discounts above 10% require the sales manager."
    }
  ]
}
```

The API also accepts a fully reviewed `summary`, `nodes`, and `edges`. Node type values may be workflow-node-type lookup ObjectIds or their seeded names, such as `human-task` or `approval`.

Clarification answers are verified by the internal AI service or its deterministic fallback. The response adds `verified`, `feedback`, and optional `appliedNodeKey` fields to each clarification question and re-scores the affected bottlenecks. Updating questions or workflow steps makes older simulations and blueprints stale; clients must generate new downstream results.

Example verified question in the response:

```json
{
  "question": "Which step requires manager approval?",
  "answer": "Discounts above 10% require the sales manager.",
  "verified": true,
  "feedback": "Verified: Approval threshold applied to the manager approval step.",
  "appliedNodeKey": "production-approval"
}
```

When `nodes` are supplied without `edges`, Express rebuilds sequential edges in the submitted node order. The update recalculates bottleneck scores before returning the populated analysis.

### Read and delete

- `GET /workflow-analyses?projectId=:projectId`
- `GET /workflow-analyses/:id`
- `DELETE /workflow-analyses/:id`

## Workflow simulations

### Create

`POST /workflow-simulations`

```json
{
  "analysisId": "66f000000000000000000003",
  "dailyItems": 50,
  "availableEmployees": 3,
  "workingMinutesPerDay": 480
}
```

The response contains `baseline` and `proposed` metrics for processing time, waiting time, handoffs, manual steps, and daily capacity.

### Read, recalculate, and delete

- `GET /workflow-simulations?projectId=:projectId`
- `GET /workflow-simulations/:id`
- `PUT /workflow-simulations/:id`
- `DELETE /workflow-simulations/:id`

## Automation blueprints

### Create

`POST /automation-blueprints`

```json
{
  "analysisId": "66f000000000000000000003",
  "simulationId": "66f000000000000000000004"
}
```

`simulationId` is optional. Supplying it grounds recommendations in the latest scenario.

### Read, update, and delete

- `GET /automation-blueprints?projectId=:projectId`
- `GET /automation-blueprints/:id`
- `PUT /automation-blueprints/:id` with editable `name` or `overview`
- `DELETE /automation-blueprints/:id`

## Internal AI API

The browser must never call these routes. They require `X-Service-Token` matching `AI_SERVICE_SECRET`.

- `POST http://localhost:8000/workflow-analyses`
- `POST http://localhost:8000/workflow-analyses/verify-review`
- `POST http://localhost:8000/workflow-simulations`
- `POST http://localhost:8000/automation-blueprints`

The only public AI route is `GET /health`.

## Expected error status codes

| Status | Meaning |
| ---: | --- |
| `400` | Validation or unsupported upload |
| `401` | Missing, invalid, or expired credentials |
| `403` | Inactive user or resource owned by another user |
| `404` | Project, evidence, analysis, simulation, or blueprint not found |
| `503` | AI service missing, unavailable, timed out, or returned an internal failure |
