# FlowTwin by Upteky

FlowTwin is an AI-assisted process-discovery and automation-design platform. It helps an organization turn narrated workflow recordings, SOPs, diagrams, spreadsheets, and screenshots into a verified process map, bottleneck report, before-and-after simulation, and implementation-ready automation blueprint.

The product does not silently deploy automation into a client's live systems. It shortens the discovery and solution-design phase while keeping employees and Upteky engineers responsible for reviewing the extracted workflow and approving the proposed changes.

## Product objective

Business processes are often spread across employee knowledge, WhatsApp conversations, spreadsheets, email, ERP systems, CRM systems, and undocumented approval rules. Before automation can begin, consultants must interview employees, reconstruct each handoff, identify delays, and document the current process.

FlowTwin provides a structured workflow:

1. Create a workflow project.
2. Upload one or more workflow artifacts.
3. Generate an AI-assisted workflow analysis.
4. Review and correct the extracted process graph.
5. Run a deterministic capacity and bottleneck simulation.
6. Generate an automation blueprint for Upteky and the client.

## MVP scenario

The first supported demonstration is a manufacturing order-to-quotation process:

```text
Customer order on WhatsApp
  -> sales employee copies details into Excel
  -> employee checks inventory in ERP
  -> employee asks production for confirmation
  -> employee prepares quotation
  -> employee sends quotation to customer
```

FlowTwin identifies repeated data entry, application switching, waiting periods, approval concentration, and manual customer updates. It then proposes a future workflow with structured intake, validation, inventory lookup, controlled approvals, and automated notifications.

## Current MVP features

- JWT registration, login, session restoration, logout, password reset, password change, and admin creation
- User-scoped workflow projects
- Multipart workflow artifact uploads
- Artifact metadata and type lookup collections
- AI-assisted workflow extraction through an internal Django service
- Editable and reorderable workflow steps with automatic bottleneck re-scoring
- Verified clarification answers that carry human-approved rules into the blueprint
- Deterministic bottleneck scoring
- Before-and-after workflow simulation
- Automation blueprint generation
- Soft deletion, audit fields, ownership enforcement, validation, pagination, filtering, and sorting
- Protected React application shell and shared Axios client
- Internal service-token authentication between Express and Django

## Architecture

The repository preserves three strict application boundaries.

```text
React/Vite browser application
  -> shared Axios client
  -> Express /api routes
  -> authentication, ownership, upload, and Joi validation middleware
  -> entity controller
  -> service/helper
  -> Mongoose model
  -> MongoDB
```

AI-assisted computation uses an internal-only path:

```text
Express service
  -> X-Service-Token
  -> Django REST view
  -> DRF serializer
  -> stateless Python service
  -> optional Gemini multimodal analysis
  -> deterministic bottleneck/simulation logic
  -> JSON response
  -> Express persists the result in MongoDB
```

Important invariants:

- The browser never calls Django or Gemini directly.
- Express owns authorization and every domain write.
- Django never connects to MongoDB.
- The Python service is stateless.
- Gemini credentials exist only in `ai/.env`.
- Uploaded files are limited by type and size.
- Domain records are soft-deleted instead of physically removed.

See `ARCHITECTURE.md` and `AGENTS.md` for binding development rules.

## Technology stack

### Client

- React 18
- Vite 6
- React Router
- Tailwind CSS 4
- Axios
- React Flow for editable workflow graphs
- Recharts for process metrics
- Lucide React icons
- React Hot Toast notifications

### Node API

- Node.js 22+
- Express 5
- MongoDB 8+
- Mongoose 8
- Joi validation
- Multer uploads
- JWT authentication
- bcrypt password hashing
- Helmet, CORS, and rate limiting

### AI service

- Python 3.12+
- Django 6
- Django REST Framework
- Google Gen AI SDK
- pytest

## Repository structure

```text
client/
  src/
    api/                    shared Axios client and entity API modules
    components/             shared UI and route guards
    context/                authentication state
    hooks/                  reusable hooks
    layouts/                application layouts
    pages/                  route-level screens

server/
  controller/               four-handler entity controllers
  helper/                   ownership and lookup helpers
  middleware/               auth, validation, upload, limits, errors
  models/                   Mongoose domain and lookup models
  routes/                   entity routes and route aggregator
  seed/                     idempotent lookup seeders
  services/                 AI client and domain orchestration
  tests/                    Node test suite
  docs/                     Postman collection

ai/
  api/serializers/          request validation
  api/views/                HTTP adapters
  services/                 stateless computation
  tests/                    pytest suite
  config/                   Django settings and routes

docs/                       product and technical documentation
```

## Domain model

### WorkflowProject

The top-level process-discovery workspace. It stores the project name, description, business area, owner, audit fields, and soft-deletion state.

### WorkflowArtifact

Metadata for supplied evidence such as a recording, SOP, diagram, spreadsheet, or screenshot. It stores the parent project, artifact type, file metadata, storage path, notes, owner, audit fields, and soft-deletion state.

### WorkflowAnalysis

The reviewed current-state process. It stores the project and artifact references, status, summary, process nodes, edges, scored bottlenecks, clarification questions, owner, audit fields, and soft-deletion state.

### WorkflowSimulation

A deterministic comparison of the current workflow and proposed automation assumptions. It stores the project and analysis references, assumptions, baseline metrics, proposed metrics, notes, owner, audit fields, and soft-deletion state.

### AutomationBlueprint

An implementation-oriented target workflow. It stores project, analysis and optional simulation references, status, overview, recommendations, proposed graph, implementation phases, owner, audit fields, and soft-deletion state.

## Lookup data

Enum-like values use lookup collections and idempotent seeders.

Workflow artifact types:

- recording
- SOP
- diagram
- spreadsheet
- image

Workflow node types:

- human task
- system task
- manual data entry
- decision
- wait
- approval

Workflow statuses include draft, processing, needs review, completed, and failed. Running `npm run seed` repeatedly must not create duplicates.

## API design

All domain endpoints require authentication. An owner can access their own records; an administrator can access all records.

| Entity | Collection path |
|---|---|
| Workflow projects | `/api/workflow-projects` |
| Workflow artifacts | `/api/workflow-artifacts` |
| Workflow analyses | `/api/workflow-analyses` |
| Workflow simulations | `/api/workflow-simulations` |
| Automation blueprints | `/api/automation-blueprints` |

Each entity follows the same route shape:

```text
GET    /api/<plural-entity>
GET    /api/<plural-entity>/:id
POST   /api/<plural-entity>
PUT    /api/<plural-entity>/:id
DELETE /api/<plural-entity>/:id
```

Creating an analysis, simulation, or blueprint performs the relevant computation. Verb-based routes such as `/analyze` or `/simulate` are intentionally avoided.

## Workflow-analysis request flow

```text
1. POST /api/workflow-projects
2. POST /api/workflow-artifacts with multipart file and projectId
3. POST /api/workflow-analyses with projectId and artifactIds
4. Express verifies ownership and sends evidence to Django
5. Django validates the request and extracts workflow JSON
6. Deterministic Python rules score bottlenecks
7. Express maps node-type names to lookup ObjectIds
8. Express saves the analysis in MongoDB
9. React displays the graph and a step editor for employee review
10. PUT /api/workflow-analyses/:id saves reordered or edited steps and re-scores bottlenecks
11. The same update verifies clarification answers and stores feedback plus the affected node key
12. React clears any loaded simulation and blueprint because they were produced from the previous analysis state
13. POST /api/workflow-simulations creates a fresh comparison from the saved analysis
14. POST /api/automation-blueprints creates the implementation plan using verified human rules only
```

## AI behavior

When `GEMINI_API_KEY` is configured, the Django service can send supported recordings, images, PDFs, and structured context to Gemini for multimodal extraction. The expected response is validated and passed through deterministic bottleneck rules.

For local development and automated tests, the service includes a deterministic fallback extractor for CSV evidence, project descriptions, and artifact notes. This makes the complete demo workflow testable without network access or an AI credential.

AI output is always treated as a draft. Users can edit or reorder steps before saving the review. Clarification answers are verified through the private AI service or the deterministic server fallback. A workflow remains in `needs-review` until every required answer is present and verified. Any saved review change makes previously loaded simulations and blueprints stale, so the client requires fresh downstream results.

## Security

- JWT payloads contain only the user id.
- Protected requests reload the user, role, and account status.
- Ownership comes from `req.user.id`, never request data.
- All writable fields are explicitly whitelisted.
- Uploaded files are restricted by MIME type and maximum size.
- Client tokens are handled only by the shared token store and Axios client.
- Django endpoints require `X-Service-Token` except `/health`.
- Gemini credentials never reach Express or the browser.
- Every read, update, and delete filters `isDeleted: false`.

Use synthetic workflow recordings and documents for the hackathon demonstration. Do not upload real client information without authorization and an approved retention policy.

## Local prerequisites

- Node.js 22+
- npm 10+
- Python 3.12+
- MongoDB 8+

## Local setup

### Recommended one-command setup

From the repository root on Windows:

```powershell
npm install
npm run setup
npm run dev
```

The root development command seeds MongoDB and starts the React client, Express API, and Django AI service together. MongoDB must already be running. The signed-in application header reports whether all required services are ready.

For the exact browser walkthrough and expected results, see [`docs/TESTING_AND_DEMO.md`](docs/TESTING_AND_DEMO.md).

### Manual service setup

#### MongoDB and Express API

```bash
cd server
npm install
copy .env.example .env
npm run seed
npm run dev
```

Default URL: `http://localhost:5000`.

#### React client

```bash
cd client
npm install
copy .env.example .env
npm run dev
```

Default URL: `http://localhost:5173`.

#### Django AI service

```bash
cd ai
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py runserver
```

Default URL: `http://localhost:8000`.

## Environment variables

### Server

Important values in `server/.env`:

```text
MONGODB_URI
JWT_SECRET
FRONTEND_URL
AI_SERVICE_URL
AI_SERVICE_SECRET
AI_TIMEOUT_MS
ARTIFACT_MAX_BYTES
```

### Client

```text
VITE_API_URL=/api
```

The relative `/api` value uses the Vite development proxy and avoids browser network errors when the site is opened from another device. Set an absolute public API URL only when the production host does not proxy `/api` to Express.

### AI service

```text
DJANGO_SECRET_KEY
AI_SERVICE_SECRET
GEMINI_API_KEY
GEMINI_MODEL
```

`AI_SERVICE_SECRET` must match between Express and Django. Use a separate value for `SERVICE_TOKEN` if Django later calls protected Node service endpoints.

## Development commands

Server:

```bash
npm run dev
npm run seed
npm test
```

Client:

```bash
npm run dev
npm run build
```

AI service:

```bash
python manage.py runserver
pytest
```

## Definition of done

A FlowTwin change is complete only when the relevant checks succeed:

- Server syntax and automated tests
- API boot check
- Happy path and `400`, `401`, `403`, and `404` endpoint checks
- MongoDB audit, reference, timestamp, and soft-deletion inspection
- Repeated seeder execution with stable counts
- Authentication regression checks
- Updated Postman collection
- Client production build
- AI pytest suite
- Updated README, environment examples, and `docs/` documentation

## Planned post-MVP work

- Object storage for retained evidence
- Background processing queue for long recordings
- Additional workflow domains and templates
- Versioned workflow graphs
- Team collaboration and comments
- n8n or client-specific integration adapters
- Controlled deployment approval workflow
- Audit export and compliance controls
- Pricing and proposal generation

FlowTwin is a process-discovery copilot, not an autonomous system administrator. Its purpose is to make consulting discovery faster, more structured, and easier to verify before implementation begins.
