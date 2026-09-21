# FlowTwin Technical Design

## System shape

FlowTwin preserves the repository's three-service boundary.

```text
React/Vite browser
      |
      | JWT + JSON/multipart
      v
Express API --------------------> MongoDB
      |
      | X-Service-Token + bounded timeout
      v
Django REST AI service ---------> Gemini API (optional)
```

- The browser calls only the Express API.
- Express owns authentication, authorization, uploads, lookup resolution, audit fields, and every database write.
- Django performs stateless extraction, bottleneck scoring, simulation, and blueprint computation.
- Django has no MongoDB configuration.
- A failed or timed-out AI request is returned by Node as a clear `503`.

## Technology stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Browser | React 18, Vite 6, React Router | Protected single-page application |
| Process map | `@xyflow/react` | Interactive current-state graph |
| Metrics | Recharts | Current-versus-proposed comparison |
| API | Express 5, Joi, Multer | REST boundary, validation, evidence upload |
| Identity | JWT, bcrypt | Existing session and password architecture |
| Data | MongoDB, Mongoose | Owner-scoped, auditable domain records |
| AI service | Django 6, Django REST Framework | Private stateless computation API |
| Multimodal AI | Google Gen AI SDK | Optional Gemini evidence extraction |
| Tests | Node test runner, pytest | Boundary and deterministic service coverage |

## Domain model

### `WorkflowProject`

The discovery workspace. It stores the name, business area, description, ownership, and audit metadata.

### `WorkflowArtifact`

Metadata for one uploaded evidence file. It references a `WorkflowArtifactType` lookup and a project. The physical file stays on the Node side.

### `WorkflowAnalysis`

One immutable-style discovery run with a reviewable result:

- artifact references;
- status lookup;
- summary;
- current-state nodes and edges;
- ranked bottlenecks;
- clarification questions with answers, verification state, feedback, and an optional affected node key.

The review endpoint may revise the ordered nodes and regenerate sequential edges. It then sends the latest nodes, bottlenecks, and questions to the private verification service. Express persists the returned verification feedback and re-scored bottlenecks.

### `WorkflowSimulation`

A versioned set of operating assumptions plus baseline and proposed metrics.

### `AutomationBlueprint`

A future-state proposal containing recommendations, proposed nodes and edges, and implementation phases.

### Lookup collections

String enums are intentionally avoided. Idempotent seeders create:

- artifact types: `recording`, `sop`, `diagram`, `spreadsheet`, `image`;
- node types: `human-task`, `system-task`, `manual-data-entry`, `decision`, `wait`, `approval`;
- statuses: `draft`, `processing`, `needs-review`, `completed`, `failed` plus the existing account statuses.

## Analysis pipeline

1. The user submits project and artifact ids.
2. Node verifies project ownership and confirms every artifact belongs to that project.
3. Node creates a `processing` analysis record.
4. Node reads the server-owned files and forwards them with structured context to Django.
5. Django validates the multipart payload.
6. If `GEMINI_API_KEY` exists, Gemini extracts a schema-constrained workflow from the artifacts.
7. Otherwise, a deterministic context extractor produces a demo-safe workflow.
8. Django normalizes keys, node types, edges, durations, and questions.
9. Deterministic rules score manual re-entry, long waits, approvals, high-duration manual work, and cross-application handoffs.
10. Node converts node type names into lookup ObjectIds and persists the result as `needs-review`.
11. If the AI service fails, Node marks the analysis `failed` and returns `503`.

## Review verification pipeline

1. React submits edited nodes or clarification answers to `PUT /api/workflow-analyses/:id`.
2. Express whitelists the review fields, maps node types, and regenerates sequential edges when the ordered steps changed.
3. Express calls `POST /workflow-analyses/verify-review` on Django with the current graph, bottlenecks, and questions.
4. Django uses Gemini when configured and otherwise applies deterministic role, threshold, exception, and timing rules.
5. The result returns `verified`, `feedback`, and `appliedNodeKey` for each question plus updated bottlenecks.
6. Express stores the revised analysis. The status remains `needs-review` while any required answer is blank or unverified; otherwise it becomes `completed`.
7. React clears loaded simulation and blueprint state. Advancing to Impact creates a fresh simulation, and the next blueprint includes verified answers only.

## Bottleneck scoring

The current MVP uses interpretable rules rather than an opaque ROI score.

| Signal | Typical score | Explanation |
| --- | ---: | --- |
| Manual re-entry or Excel copying | 88 | High repetition and data-error exposure |
| Waiting step of 20+ minutes | 64–95 | Queue and response dependency |
| Central approval | 68 | Potential serialized constraint |
| Manual task of 10+ minutes | 62 | Material active effort |
| Cross-application manual handoff | 58 | Context loss and duplicate entry risk |

The score is prioritization evidence, not a financial guarantee.

The same rules run again after a saved step edit. Changes to duration, waiting time, actor, application, manual status, or node order can therefore change the ranked bottlenecks shown in the workspace.

## Simulation model

Baseline processing and waiting time are the sums of confirmed node values. Capacity is:

```text
floor((available employees × working minutes per employee) / processing minutes per item)
```

For high-scoring manual nodes, the MVP future-state assumption is:

- 65% reduction in active processing time;
- 75% reduction in waiting time attached to that node;
- one manual step removed;
- approximately one handoff removed per two automated steps.

These assumptions are centralized in the Python service and covered by deterministic tests.

Simulation notes identify the calculation as an estimate. The client does not reuse a loaded simulation after the underlying analysis changes.

## Blueprint rule handling

The blueprint service receives the latest clarification questions with the reviewed graph. It includes only answers where `verified` is true and the answer is non-empty. Approval rules remain human-controlled for the threshold or exception described by the reviewer. Unverified text does not affect the blueprint overview or recommendations.

## Security and data handling

- Every browser endpoint requires JWT authentication.
- Resource routes use the shared ownership middleware.
- Owner ids are always taken from the authenticated request.
- Joi strips unknown fields and validates file metadata requests.
- Multer enforces MIME allowlisting and a configurable size limit.
- Django rejects every non-health request without the shared service token.
- Domain deletion is soft deletion.
- Secrets exist only in ignored `.env` files and documented placeholders.
- The UI explicitly preserves human approval for sensitive decisions.

## Reliability decisions

- AI service calls have a configurable 120-second timeout.
- A deterministic fallback keeps the demo functional without a paid AI key.
- Review verification also has a server-side fallback, so an unavailable AI service does not prevent a reviewer from saving usable answers.
- Lookup seeders are idempotent and safe to run during every API start.
- Each analysis, simulation, and blueprint is persisted separately, creating an audit trail instead of overwriting the original evidence.

## Production hardening

Before production use:

1. Move evidence to encrypted object storage with malware scanning and retention rules.
2. Process recordings with a queue, worker, and progress channel.
3. Add artifact text extraction and timestamp-level citations.
4. Add tenant isolation beyond user ownership.
5. Encrypt especially sensitive extracted content and redact secrets before model calls.
6. Add integration tests using an isolated MongoDB database.
7. Split heavy client graph/chart dependencies into lazy-loaded chunks.
