# Architecture

## Request flow

```text
React page
  -> client/src/api/<entity>.api.js
  -> Express /api/<plural-entity>
  -> authentication and validation middleware
  -> one entity controller
  -> service/helper when behavior is shared
  -> Mongoose model
  -> MongoDB
```

AI-assisted computation follows a second internal-only path:

```text
Express service
  -> X-Service-Token
  -> Django REST view
  -> serializer
  -> pure Python service
  -> JSON response
```

## Server topology

```text
server/
  config/                 database and runtime configuration
  controller/
    auth/                 grandfathered authentication workflow
    example/              canonical four-handler example
    workflow/             FlowTwin project, evidence, analysis, simulation, and blueprint entities
  docs/                   saved API request collection
  helper/                 lookup and small shared helpers
  jobs/                   scheduled jobs only
  middleware/             authentication, validation, limits, errors
  migrations/             ordered data migrations
  models/
    User/                 identity, credentials, roles, auth activity
    setting/Status/       reusable lookup collections
    Example/              canonical domain model
    Workflow/             process-discovery domain and lookup models
  routes/                 one route file per controller and one aggregator
  scripts/                operator-run scripts
  seed/                   idempotent lookup seeders
  services/               reusable business logic and external clients
  tests/                  automated server tests
  index.js                process entry point
```

## Client topology

```text
client/src/
  api/                    shared HTTP client and entity API modules
  components/             shared components and route guards
  context/                application-wide providers
  hooks/                  context access and reusable hooks
  layouts/                route layouts
  pages/                  route-level screens grouped by page
    WorkflowProjects/     discovery workspace list and creation
    WorkflowWorkspace/    evidence, process map, simulation, and blueprint journey
  assets/                 source-controlled images and visual assets
  utils/                  pure browser utilities
  App.jsx                 route map
  main.jsx                provider composition
```

## AI topology

```text
ai/
  api/
    serializers/          request validation
    views/                HTTP adapters
    middleware.py         Node-to-AI service authentication
  config/                 Django settings and URL registry
  scrapers/               external source adapters when the product needs them
  services/               pure computation
    workflow_analysis.py  extraction, normalization, and bottleneck scoring
    workflow_simulation.py deterministic what-if metrics
    automation_blueprint.py future-state recommendations and pilot phases
  templates/              file-backed output templates
  tests/                  pytest suite
  utils/                  shared pure Python utilities
  manage.py               Django entry point
```

## Adding a domain entity

Copy the `Example` model, example controller, example routes, and example validation schema. Rename only the entity-specific pieces. Mount the new routes in `server/routes/index.js`, add an API module and page on the client, save the requests in the Postman collection, then run the complete verification matrix in `AGENTS.md`.

Do not expand a controller when a feature creates another record. Name that record and give it its own model, controller, and route file.

## FlowTwin domain flow

```text
WorkflowProject
  -> WorkflowArtifact (one or more pieces of evidence)
  -> WorkflowAnalysis (editable current-state graph, scored bottlenecks, and verified questions)
  -> WorkflowSimulation (baseline and proposed metrics)
  -> AutomationBlueprint (verified rules, future-state graph, and implementation phases)
```

Each stage is a separate owner-scoped, auditable, soft-deleted entity. An analysis keeps references to the evidence that produced it. Saving reordered steps or clarification answers invokes the private review-verification service, re-scores bottlenecks, and persists `verified`, `feedback`, and `appliedNodeKey` on each question. The client clears loaded simulations and blueprints after an analysis change and creates new downstream records from the latest saved state.
