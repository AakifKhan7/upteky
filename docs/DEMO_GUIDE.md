# FlowTwin Hackathon Demo Guide

## Demo goal

In five minutes, prove that FlowTwin can replace a long discovery phase with an evidence-first, verifiable path to an automation decision.

## Before presenting

1. Start MongoDB.
2. Start the AI service on port `8000`.
3. Seed and start the Node API on port `5000`.
4. Start the client on port `5173`.
5. Register a demo user or sign in with a prepared account.
6. Prepare a small PDF, screenshot, spreadsheet, or narrated recording describing an order-to-quotation workflow.
7. Include useful notes so the deterministic fallback works even if the external AI key is unavailable.

Suggested note:

> Sales receives a customer request in WhatsApp, then copies the product and quantity into Excel. Next the salesperson checks stock in the ERP, then waits for production approval. Finally sales prepares the quotation and sends it by email.

## Five-minute story

### 0:00–0:40 — The problem

Say:

> Before an automation team can build anything, it spends days asking employees how a process works. The answer is often incomplete because the real workflow lives across messages, spreadsheets, systems, and waiting. FlowTwin starts with evidence instead.

Show the landing page and its current-state preview.

### 0:40–1:30 — Evidence instead of interviews

Open **Workflows**, create **Order to quotation**, and upload the prepared artifact. Explain that the user can provide a screen recording, SOP, diagram, spreadsheet, or screenshot.

Call out that the artifact belongs to the authenticated user and is never sent directly from the browser to the AI service.

### 1:30–2:50 — Digital twin and verified review

Choose **Analyze workflow**. On the process map, point to:

- the ordered steps;
- different systems;
- active versus waiting time;
- orange bottleneck nodes;
- the ranked, plain-language explanation;
- clarification questions that prevent the model from hiding uncertainty.

Open **Modify Workflow Steps**, adjust one duration, move a step, and choose **Save & Re-score**. Point out that the graph order and bottleneck scores now reflect the reviewed process. Enter the prepared approval and exception answers, choose **Save review**, and show the verification feedback beneath each question.

Say:

> FlowTwin reconstructs a draft, lets the process owner correct it, and verifies the operating rules before those rules affect the blueprint.

### 2:50–3:40 — Simulate before building

Open **Impact**. Use:

- 50 incoming requests per day;
- 3 employees;
- 480 minutes per employee.

Choose **Estimate impact**. The workspace creates a fresh simulation from the latest saved review. Compare current versus proposed processing time, waiting time, manual steps, handoffs, and capacity.

Say:

> The model is intentionally transparent. These are estimates based on the reviewed steps and visible assumptions, not a magic ROI promise.

### 3:40–4:40 — Automation blueprint

Generate the blueprint. Show the verified approval rule in the overview, then show that each recommendation explains:

- the observed problem;
- the proposed solution;
- expected impact;
- integration path;
- whether a person must remain in control.

Finish with the three-stage pilot roadmap: validate and measure, build the pilot, then pilot and improve.

### 4:40–5:00 — Closing line

> Upteky no longer begins by asking everyone to explain the process. FlowTwin watches the evidence, builds a digital twin, proves where the bottleneck is, and tells the team exactly what is worth automating first.

## Reliability fallback

If Gemini is unavailable, do not stop the demo. The deterministic analyzer uses the project description and artifact notes to produce a connected workflow and rule-based bottleneck assessment. This fallback is part of the product design: the demo and basic workflow remain functional without an external model call.

## Judge questions

### How is this different from process mining?

Traditional process mining is strongest when clean event logs already exist. FlowTwin starts earlier, with human-readable evidence and recordings, then creates the structured process graph needed for measurement.

### How do you prevent AI hallucination?

The AI output is schema constrained and normalized. Deterministic rules score bottlenecks, while the reviewer can correct the step order and timing. Clarification answers receive verification feedback, and only verified rules enter the blueprint. The product does not execute client-system changes.

### Why use both Node and Python?

Node keeps authentication, authorization, files, and persistence in one trusted boundary. Python contains replaceable stateless analysis. This prevents the model service from becoming a second data-access path.

### What would be productionized next?

Encrypted object storage, transcription with timestamp citations, queued analysis, tenant isolation, connector discovery, version comparison, and BPMN/report export.
