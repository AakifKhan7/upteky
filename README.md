# Full-stack project boilerplate

An auth-ready starter that preserves the JobGennie architecture without carrying over its job-search domain code.

Prerequisites: Node.js 22+, Python 3.12+, and MongoDB 8+.

## Included

- Express 5 API with MongoDB and Mongoose
- JWT registration, login, session restoration, logout, password reset, password change, and admin creation
- Separate user profile, credential, role, status, and auth-activity collections
- Authentication, admin, service-token, ownership, validation, rate-limit, security-header, and error middleware
- Idempotent role and status seeders plus an admin bootstrap script
- React/Vite client with auth context, shared Axios client, protected routing, and auth screens
- Stateless Django REST service scaffold protected by a shared service token
- Canonical example entity across model, controller, validation, routes, and client API
- Postman collection and binding development rules

## Start locally

### MongoDB and Node API

```bash
cd server
npm install
copy .env.example .env
npm run seed
npm run dev
```

### React client

```bash
cd client
npm install
copy .env.example .env
npm run dev
```

### Python service

```bash
cd ai
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py runserver
```

Use different values for `SERVICE_TOKEN` and `AI_SERVICE_SECRET` unless the corresponding integration explicitly shares one. Generate a long random `JWT_SECRET` before using the project outside local development.

## Default endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/forgot-password` | Public |
| POST | `/api/auth/reset-password` | Public |
| POST | `/api/auth/refresh-token` | Public with bearer token |
| POST | `/api/auth/logout` | Authenticated |
| GET | `/api/auth/me` | Authenticated |
| POST | `/api/auth/change-password` | Authenticated |
| POST | `/api/auth/register-admin` | Admin |
| GET/POST | `/api/examples` | Authenticated |
| GET/PUT/DELETE | `/api/examples/:id` | Authenticated owner or admin |
| GET | `http://localhost:8000/health` | Public |

Read `AGENTS.md` before implementing a feature. It defines the mandatory conventions and test gates.
"# upteky" 
