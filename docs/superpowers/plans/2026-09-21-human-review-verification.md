# AI Auto-Verification & Review Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow users' answers in the Human Review section to be actively verified by the AI, display instant explanatory feedback in the UI, dynamically update workflow bottlenecks, and feed the verified business rules into the Automation Blueprint.

**Architecture:** 
- The Python Django AI service provides a stateless `POST /workflow-analyses/verify-review` endpoint that evaluates answers using Gemini (or deterministic keyword/threshold rules), produces verification feedback, and updates bottleneck suggestions.
- The Node Express API updates `WorkflowAnalysis` schema, coordinates with the AI service on review submission (`PUT /api/workflow-analyses/:id`), persists verified questions & updated bottlenecks, and passes verified rules to `automationBlueprintService`.
- The React client in `WorkflowWorkspace.jsx` displays verification badges, rule explanations, and real-time updated bottlenecks on the Process Map.

**Tech Stack:** Django REST Framework, Google Gen AI SDK, Express 5, Mongoose 8, React 18, Tailwind CSS, Lucide icons.

---

### Task 1: Python AI Service — Verification & Blueprint Rule Ingestion

**Files:**
- Modify: `ai/services/workflow_analysis.py`
- Modify: `ai/services/automation_blueprint.py`
- Modify: `ai/api/views/workflow_analysis.py` (or `ai/config/urls.py` / router)
- Test: `ai/tests/test_workflow_analysis.py`

- [x] **Step 1: Write test for `verify_review` in `ai/tests/`**
- [x] **Step 2: Run pytest to verify test fails**
- [x] **Step 3: Implement `verify_clarification_answers` in `ai/services/workflow_analysis.py` and hook into API view**
- [x] **Step 4: Update `ai/services/automation_blueprint.py` to incorporate verified clarification answers into recommendations and overview**
- [x] **Step 5: Run pytest to verify all tests pass**
- [x] **Step 6: Commit changes**

---

### Task 2: Node Express Backend — Schema, Service, & Controller Updates

**Files:**
- Modify: `server/models/Workflow/workflowAnalysis.model.js`
- Modify: `server/services/workflowAnalysis.service.js`
- Modify: `server/controller/workflow/workflowAnalysis.Controller.js`
- Modify: `server/services/automationBlueprint.service.js`
- Test: `server/tests/workflowAnalysis.test.js`

- [x] **Step 1: Update `workflowAnalysis.model.js` schema for `clarificationQuestions` to include `verified`, `feedback`, `appliedNodeKey`**
- [x] **Step 2: Add `verifyReview` method in `server/services/workflowAnalysis.service.js`**
- [x] **Step 3: Update `update` handler in `workflowAnalysis.Controller.js` to call `verifyReview` and save updated bottlenecks & questions**
- [x] **Step 4: Update `automationBlueprint.service.js` to pass `clarificationQuestions` to AI service**
- [x] **Step 5: Run server tests to verify persistence and API updates**
- [x] **Step 6: Commit changes**

---

### Task 3: React Client — Human Review UI with AI Verification Badges & Feedback

**Files:**
- Modify: `client/src/pages/WorkflowWorkspace/WorkflowWorkspace.jsx`
- Modify: `client/src/index.css` (or workspace styles)

- [x] **Step 1: Update Human Review card in `WorkflowWorkspace.jsx` to show verification status badge and AI feedback text under each question**
- [x] **Step 2: Ensure `confirmMap` (`Save review`) updates local `analysis` state with returned `analysis` (including new bottlenecks and feedback)**
- [x] **Step 3: Add CSS styling for verified badge (green check + highlight) and guidance feedback**
- [x] **Step 4: Build client (`npm run build --prefix client`) to verify no compilation errors**
- [x] **Step 5: Commit changes**

---

### Task 4: End-to-End Verification

- [x] **Step 1: Verify running dev services pick up backend and client changes**
- [x] **Step 2: Test submitting clarification answer in the UI and verify:**
  - Status changes and feedback message appears immediately
  - Bottlenecks update on the Process Map
  - Blueprint generated in Step 4 contains the verified human rule
- [ ] **Step 3: Run `graphify update .` if Graphify is installed for this repository**
