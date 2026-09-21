# Design Specification: AI Auto-Verification & Review Feedback Integration

## 1. Objective
Enable FlowTwin's Human Review section to verify clarification answers, provide immediate explanatory feedback, update workflow bottlenecks, and inject verified business rules into the Automation Blueprint. The same review stage also supports editing and reordering workflow steps before downstream results are regenerated.

## 2. Architecture & Data Flow
1. **Frontend (`WorkflowWorkspace.jsx`)**:
   - Submits `clarificationQuestions` with user `answer`s to `PUT /api/workflow-analyses/:id`.
   - Renders AI feedback pills (`verified: true/false`, `feedback: "..."`) below each question.
   - Refreshes bottleneck cards and graph data based on the updated analysis response.
   - Clears loaded simulation and blueprint state after step or review changes so downstream results are regenerated from the latest analysis.

2. **Express Backend**:
   - `workflowAnalysis.model.js`: Updates schema for `clarificationQuestions` items to include:
     - `verified`: Boolean (default: false)
     - `feedback`: String (default: "")
     - `appliedNodeKey`: String (optional, node affected by rule)
   - `workflowAnalysis.Controller.js`:
     - When `clarificationQuestions` are submitted with answers, calls `workflowAnalysisService.verifyReview({ analysis, clarificationQuestions })`.
     - Updates `analysis.clarificationQuestions` and `analysis.bottlenecks` with AI feedback.
     - Persists changes and returns populated analysis.
   - `automationBlueprint.service.js`:
     - Passes verified `clarificationQuestions` to the AI blueprint endpoint (`POST /automation-blueprints`).

3. **Django AI Service**:
   - New endpoint: `POST /workflow-analyses/verify-review`
   - In `workflow_analysis.py`:
     - `verify_clarification_answers(payload)`:
       - If `GEMINI_API_KEY` is present, prompts Gemini to validate each answer against the workflow nodes, determine if it represents a valid business rule/exception/fix, provide clear feedback, and generate targeted bottleneck adjustments.
       - Deterministic fallback: Parses keywords (e.g. "discount", "manager", "approval", "stock", "exception", percentages, numbers, minutes) to verify if the answer provides actionable context. Adjusts approval/exception bottlenecks and supplies clear feedback (e.g., *"Verified: Applied threshold rule to approval bottleneck"*).
   - In `automation_blueprint.py`:
     - `build_blueprint(payload)`:
       - Considers verified clarification answers when drafting recommendations and governance notes (e.g., *"Human approval retained for discounts exceeding threshold, automated for standard orders"*).

## 3. Schema & Validation Details
- **Question Schema**:
  ```json
  {
    "question": "Which step requires a manager or customer approval?",
    "answer": "Discounts above 10% require the sales manager.",
    "verified": true,
    "feedback": "Verified: Rule identified. Orders with <= 10% discount can be auto-approved, retaining human approval for exceptions."
  }
  ```
- **Bottleneck Update**:
  - The approval bottleneck updates its `suggestedAutomation` and `reason` based on the verified rule instead of generic text.

## 4. Error Handling & Edge Cases
- **Empty or blank answers**: Marked `verified: false`, feedback prompts user for details; bottleneck remains unchanged.
- **Unclear or nonsensical answers**: AI flags as unverified with guidance on what information is needed (e.g., *"Answer could not be mapped to any step; please specify the approval role or threshold"*).
- **Network or AI service timeout**: Falls back cleanly to deterministic keyword matching so the review is never blocked.
- **Changed workflow order or timing**: Rebuilds sequential edges, recalculates bottlenecks, and requires a fresh simulation and blueprint in the client.
