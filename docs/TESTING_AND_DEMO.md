# FlowTwin Complete Testing and Demo

## Start everything with one command

From `D:\upteky`, run:

```powershell
npm install
npm run setup
npm run dev
```

`npm run setup` installs the server, client, and Python dependencies, creates missing local `.env` files from their examples, and runs all lookup seeders. It never overwrites an existing `.env` file.

`npm run dev` starts all three required services:

| Service | URL |
| --- | --- |
| React application | `http://localhost:5173` |
| Express API | `http://localhost:5000/api` |
| Django AI service | `http://localhost:8000` |

MongoDB must already be running locally. Leave the terminal open while testing. The application header should display **All services ready**. If it says **AI service offline** or **API offline**, inspect the named service output in the same terminal.

## Complete browser test

### 1. Register

Open `http://localhost:5173/register` and create a local account.

Example values:

```text
First name: Demo
Last name: User
Email: demo@flowtwin.local
Password: Demo!Pass123
```

Expected result: the dashboard opens and the header shows **All services ready**.

### 2. Create a workflow

Open **Workflows** and enter:

```text
Project name: Order to quotation
Business area: Sales operations
Description: Sales receives a customer request in WhatsApp, then copies the product and quantity into Excel, then checks stock in the ERP, then waits for production approval, then prepares and sends the quotation by email.
```

Choose **Create workspace**, then **Open workspace**.

Expected result: the Evidence stage opens and the step banner says **Step 1 of 4**.

### 3. Upload evidence

Use this included demo file:

```text
D:\upteky\docs\demo\order-to-quotation.csv
```

Add this context:

```text
Sales receives a customer request in WhatsApp, then copies it into Excel, then checks the ERP, then waits for production approval, then emails a quotation.
```

Choose **Upload evidence**.

Expected result: the file appears in the Evidence vault as a spreadsheet.

### 4. Analyze the workflow

Choose **Analyze workflow**.

Expected result:

- the Process map stage opens;
- five workflow steps are visible;
- manual Excel re-entry is the highest-scoring bottleneck;
- approval waiting remains visible;
- the Human review card contains clarification questions.

Optional editor check: choose **Modify Workflow Steps**, change a duration, reorder two steps, and choose **Save & Re-score**. The graph and bottleneck scores should update. The previous impact and blueprint results must remain unavailable until they are regenerated from the edited process.

If `GEMINI_API_KEY` is empty, the deterministic fallback reads the included CSV and produces the same five-step workflow. This is expected and requires no external API key.

### 5. Complete human review

Use these example answers:

```text
Approval: Discounts above 10% require the sales manager.
Common exception: Requested inventory is not available.
```

Choose **Save review**, then **Estimate impact**.

Expected result: answered questions show verification feedback, the status changes to **completed**, and the Impact stage opens.

### 6. Run the simulation

Enter:

```text
Incoming items per day: 50
Employees: 3
Working minutes: 480
```

Choose **Run simulation**.

Expected deterministic fallback result:

- baseline processing time: 38 minutes;
- proposed processing time: 23.7 minutes;
- baseline waiting time: 60 minutes;
- proposed waiting time: 15 minutes;
- human approval remains a manual responsibility;
- daily capacity increases from 37 to 60 items.

### 7. Generate the blueprint

Choose **Generate automation blueprint**.

Expected result:

- recommendations explain the problem, solution, impact, and integration path;
- the approval recommendation says **Human approval retained**;
- the roadmap contains Validate and measure, Build the pilot, and Pilot and improve.

## Automated verification

Stop the development stack with `Ctrl+C`, then run:

```powershell
npm run check
```

This runs the server tests, AI tests, and the client production build.

Expected verified result for the current implementation:

- 9 server tests pass;
- 16 AI tests pass;
- the client production build succeeds.

## API checks

Import this collection into Postman:

```text
D:\upteky\server\docs\Boilerplate.postman_collection.json
```

Run Register or Login first so the collection stores a token. The collection includes workflow happy paths and `400`, `401`, `403`, and `404` examples.

## Network-error checklist

### The header says API offline

- Confirm MongoDB is running.
- Confirm the `API` process is listening on port `5000`.
- Open `http://localhost:5000/api/health`.
- Run the application with the root `npm run dev` command, not the client alone.

### The header says AI service offline

- Confirm the `AI` process is listening on port `8000`.
- Open `http://localhost:8000/health`.
- Verify that `AI_SERVICE_SECRET` has the same value in `server/.env` and `ai/.env`.

### The application loads but requests fail on another device

The development client now uses the `/api` Vite proxy, so browser requests are no longer hard-coded to the viewer's `localhost:5000`. For a production deployment, set `VITE_API_URL` to the public Express API URL or configure the host to proxy `/api` to Express.

### Analysis returns `503`

The Express API is working, but it cannot reach Django or Django rejected the request. Check the `AI` terminal output and the shared service secret.
