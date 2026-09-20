# Project development rules

These rules are binding for every future change. Read this file and `ARCHITECTURE.md` before writing code.

## Golden rule

Copy the nearest existing sibling. Do not invent a second architecture, response shape, naming scheme, or authentication path.

## Repository boundaries

- `client/` owns the React/Vite browser application.
- `server/` owns the Express API, MongoDB persistence, authorization, and all domain writes.
- `ai/` owns stateless Python computation. It never connects to MongoDB and is callable only by the Node API.
- Browser code never calls `ai/` directly.
- Secrets live only in local `.env` files. Every variable must have a placeholder in the matching `.env.example`.

## File naming and modules

- New server files use `<camelCaseEntity>.<layer>.js`.
- Models: `server/models/<Domain>/<entity>.model.js`.
- Controllers: `server/controller/<domain>/<entity>.Controller.js`.
- Routes: `server/routes/<entity>.Routes.js`.
- Helpers: `server/helper/<entity>.helper.js`.
- Services: `server/services/<entity>.service.js`.
- Seeders: `server/seed/<entity>.seeder.js`.
- Use ES modules only. Every local JavaScript import includes `.js`.
- Use two-space indentation. Match quote style in the nearest sibling.
- Keep comments rare. Explain only a non-obvious reason; never narrate the code.
- No banners, JSDoc boilerplate, emoji, TODOs, commented-out code, or leftover `console.log` calls.

## Models

Every domain schema includes:

```js
createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
isDeleted: { type: Boolean, default: false },
```

Every schema uses `{ timestamps: true }`.

- Relations are `mongoose.Schema.Types.ObjectId` plus `ref`; never embed a foreign document or store a string id.
- Enum-like values use a lookup collection and idempotent seeder, never a Mongoose string enum.
- Credentials stay in `UserAuth`, separate from the user profile.
- Never physically delete domain data. Delete means setting `isDeleted: true` and `updatedBy`.
- Every read, update, and delete query filters `isDeleted: false`.
- Owner ids come from `req.user.id`, never request data.

## Controllers

One controller represents one entity and exposes no more than these handlers, in this order:

1. `add`
2. `update`
3. `list`
4. `delete`

Fewer handlers are allowed when the entity genuinely does not support an operation. A fifth handler is never allowed. Authentication is the only grandfathered workflow controller.

- `list` owns collection reads, `/:id`, search, filters, ownership scope, pagination, and sorting.
- If an action creates or changes another kind of record, make that record a separate entity with its own controller.
- Controllers never import controllers. Shared behavior belongs in `services/` or `helper/`.
- Every handler is `async (req, res)`, contains one `try/catch`, and returns JSON with a `message` key.
- Use `201` for create, `200` for successful read/update/delete, `400` for validation, `401` for missing/invalid credentials, `403` for authorization, `404` for missing data, and `500` for unexpected errors.
- Whitelist writable fields. Never spread untrusted request bodies into admin-controlled fields.

## Routes

Routes contain no business logic. A normal CRUD route file has only:

```js
router.get('/', authenticateToken, controller.list);
router.get('/:id', authenticateToken, controller.list);
router.post('/', authenticateToken, controller.add);
router.put('/:id', authenticateToken, controller.update);
router.delete('/:id', authenticateToken, controller.delete);
```

- Order public routes first, authenticated routes second, and admin routes last.
- Use plural kebab-case nouns. Do not put verbs in URLs.
- Mount every route exactly once in `server/routes/index.js`.
- `server/index.js` mounts only the route aggregator at `/api`.
- Use `verifyResourceOwnership` for owned records rather than hand-written route checks.

## Validation and lookup data

- Validate request bodies at the boundary with Joi schemas in `server/middleware/validate.js`.
- Authentication may use its established required-string validation.
- A lookup model ships with an idempotent seeder in the same change.
- Register every seeder in `server/seed/runSeed.js`.
- Running `npm run seed` twice must not change document counts.

## Authentication invariants

- JWT payloads contain only the user id.
- `authenticateToken` loads the user, role, and account status on every protected request.
- Inactive or soft-deleted users are rejected.
- Role checks use the populated `UserRole`; clients cannot assign roles.
- Registration always assigns the regular-user role and active status on the server.
- Only an authenticated admin can create another admin.
- Passwords are hashed with bcrypt and must satisfy the shared password policy.
- Password reset tokens are random, expiring, single-use values.
- Client tokens are written only through `tokenStore` and attached by the shared Axios client.
- A `401` or `403` clears the browser session through the shared unauthorized handler.

## Client architecture

- Pages live in `client/src/pages/<Page>/<Page>.jsx`.
- Shared UI lives in `client/src/components/`; layouts live in `client/src/layouts/`.
- API modules live in `client/src/api/` and use the shared Axios client.
- Authentication state lives only in `AuthContext`; consume it through `useAuth`.
- Protected screens are nested under `ProtectedRoute` and `AppLayout`.
- Never call Axios directly from a page when an API module exists.
- Keep server field names and API response shapes authoritative.

## AI service architecture

- Django REST views live in `ai/api/views/` and delegate computation to `ai/services/`.
- Serializers validate all incoming payloads before service calls.
- The service is stateless and has no database configuration.
- All non-health endpoints require `X-Service-Token` matching `AI_SERVICE_SECRET`.
- Every new service function gets deterministic pytest coverage.
- Node integrations must time out and return a clear `503` when the AI service is unavailable.

## Definition of done

A change is complete only after all applicable checks pass:

- Run server syntax/tests and boot the API.
- Exercise happy path, `400`, `401`, `403`, and `404` cases for every endpoint.
- Inspect saved MongoDB documents for audit fields, timestamps, refs, and soft deletion.
- Exercise each `list` query parameter separately.
- Run authentication regression requests after shared server changes.
- Save endpoint requests in `server/docs/Boilerplate.postman_collection.json`.
- Run seeders twice when lookup data changes.
- Run `npm run build` in `client/`.
- Run `pytest` in `ai/` when Python changes.
- Update `.env.example`, README, and API documentation when interfaces change.
- Never report unexecuted code as working.

## Git discipline

- Work on the current branch unless the user asks otherwise.
- Do not reformat or rename unrelated code.
- Never commit secrets, generated dependencies, caches, uploads, or build output.
- Use short scoped commit messages such as `feat(projects): add project CRUD endpoints`.
- Do not add co-author trailers.
