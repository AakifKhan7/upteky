# FlowTwin Product Specification

## Product statement

FlowTwin converts evidence of a real business process into a human-verifiable digital twin, identifies measurable bottlenecks, simulates an improved future state, and produces a phased automation blueprint.

The product replaces the slowest part of traditional automation consulting: repeated interviews used to reconstruct how work actually happens. It does not promise blind end-to-end automation. It makes the process visible first, separates facts from assumptions, and keeps people responsible for approvals and exceptions.

## Hackathon problem

Automation teams often spend days interviewing employees before they can answer basic questions:

- What are the actual steps?
- Which people and applications are involved?
- Where is information re-entered?
- Where does work wait?
- Which decisions must remain human?
- What should be automated first?

Interview-only discovery is slow, subjective, and difficult to verify. Existing process-mining products often require structured event logs and enterprise integration before they provide value. FlowTwin starts with evidence a small business already has: a narrated screen recording, an SOP, a diagram, a spreadsheet, or screenshots.

## Target user

The primary user is an operations lead, founder, analyst, or automation consultant investigating one repeated business workflow. The initial demonstration focuses on an order-to-quotation workflow:

1. A customer sends a request through WhatsApp.
2. Sales copies the details into Excel.
3. Availability is checked in an ERP.
4. The workflow waits for production or manager confirmation.
5. A quotation is prepared and sent by email.

## MVP journey

### 1. Create a workflow workspace

The user names the workflow, identifies the business area, and provides a short description. Each workspace is owner-scoped.

### 2. Add evidence

The user uploads one or more supported artifacts:

- MP4 or WebM workflow recordings
- PDF SOPs and process documents
- PNG or JPEG diagrams and screenshots
- CSV, XLS, or XLSX operational files

Optional notes explain the actors, systems, delays, and known exceptions. Files are stored by Node; metadata is persisted in MongoDB.

### 3. Discover the current-state workflow

The Node API sends a bounded, authenticated multipart request to the private Python AI service. The service returns:

- ordered workflow nodes;
- directed edges;
- actors and applications;
- active and waiting time;
- node classifications;
- evidence-backed bottlenecks;
- clarification questions.

Gemini multimodal extraction is used when configured. A deterministic local extractor supports development and a reliable offline demo.

### 4. Verify the digital twin

The current state appears as an interactive graph. High-risk nodes are visually highlighted. A ranked bottleneck list explains the cause and a possible automation. The user can edit, add, remove, or reorder workflow steps. Saving the step editor rebuilds sequential edges and recalculates bottleneck scores from the revised durations, waiting time, applications, and actors.

The user answers clarification questions so unknowns remain explicit. FlowTwin verifies each answer, explains how it applies, and associates an actionable rule with the affected node when possible. Unverified answers remain visible for correction and do not enter the automation blueprint.

### 5. Simulate the impact

The user supplies daily volume, available employees, and working minutes. The deterministic model compares current and proposed metrics:

- processing minutes;
- waiting minutes;
- manual steps;
- handoffs;
- estimated daily capacity.

Results are planning estimates and are labelled accordingly. The Impact phase creates a fresh simulation when the user advances from a changed review. Earlier results are treated as stale after workflow or review edits.

### 6. Generate an automation blueprint

The blueprint includes:

- the problem at each target step;
- the proposed intervention;
- expected operational impact;
- likely integration path;
- whether human approval must remain;
- a three-phase pilot roadmap.

Only verified clarification answers are carried into the blueprint overview and recommendations. The blueprint is regenerated after review changes so it cannot silently reuse an older process interpretation.

## Product principles

### Evidence before automation

Every recommendation begins with an artifact and an extracted current-state map.

### Human verification before confidence

Missing context becomes a clarification question. Verification feedback tells the reviewer whether the answer supplies a usable role, criterion, threshold, or exception. Unverified answers remain outside the blueprint.

### Automate movement, not accountability

Repetitive copying, routing, notification, and synchronization are preferred automation targets. Approvals and ambiguous exceptions remain visible human steps.

### Simulate before implementation

Users see assumptions and estimated impact before investing in an integration.

### Traceable and owner-scoped

Every domain record contains ownership, audit fields, timestamps, and soft deletion.

## Success criteria

The MVP succeeds when a first-time user can complete the following without assistance:

1. Create a workflow project.
2. Upload at least one piece of evidence.
3. Produce a connected current-state graph.
4. Correct or reorder the extracted steps and see bottleneck scores update.
5. Submit clarification answers and understand the verification feedback.
6. Run a fresh what-if simulation from the reviewed workflow.
7. Receive an actionable pilot blueprint that uses verified human rules and retains required approvals.

## Deliberate MVP boundaries

- FlowTwin proposes automation; it does not execute changes in client systems.
- Simulation estimates are deterministic planning aids, not guaranteed ROI.
- The MVP provides a guided step editor, not OCR correction or a full BPMN editor.
- Uploaded files use local disk storage. Production deployment should use encrypted object storage and signed access.
- A single analysis is processed synchronously. A production version should use a queue and progress events for long recordings.

## Post-MVP path

1. Add transcription with timestamps and evidence citations per node.
2. Import BPMN and ER diagrams as structured graphs.
3. Add collaboration, reviewer assignments, and version comparison.
4. Add connector discovery for ERP, CRM, email, forms, and messaging systems.
5. Add reusable automation recipes and implementation cost ranges.
6. Export a signed assessment report and BPMN-compatible workflow.
