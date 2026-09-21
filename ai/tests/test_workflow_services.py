from django.core.files.uploadedfile import SimpleUploadedFile

from services.automation_blueprint import build_blueprint
from services.workflow_analysis import analyze_workflow, detect_bottlenecks
from services.workflow_simulation import simulate_workflow


def sample_nodes():
    return [
        {
            "nodeKey": "receive-request",
            "title": "Receive request",
            "actor": "Sales",
            "application": "WhatsApp",
            "durationMinutes": 5,
            "waitMinutes": 0,
            "manual": True,
            "nodeType": "human-task",
        },
        {
            "nodeKey": "copy-to-excel",
            "title": "Copy request to Excel",
            "actor": "Sales",
            "application": "Excel",
            "durationMinutes": 12,
            "waitMinutes": 0,
            "manual": True,
            "nodeType": "manual-data-entry",
        },
        {
            "nodeKey": "wait-for-approval",
            "title": "Wait for approval",
            "actor": "Manager",
            "application": "Email",
            "durationMinutes": 3,
            "waitMinutes": 60,
            "manual": True,
            "nodeType": "approval",
        },
    ]


def sample_edges():
    return [
        {"sourceNodeKey": "receive-request", "targetNodeKey": "copy-to-excel", "condition": ""},
        {"sourceNodeKey": "copy-to-excel", "targetNodeKey": "wait-for-approval", "condition": ""},
    ]


def test_analysis_fallback_extracts_a_connected_workflow(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    result = analyze_workflow(
        {
            "project": {
                "name": "Order to quote",
                "description": "Receive request in WhatsApp, then copy details to Excel, then wait for approval.",
            },
            "artifacts": [{"originalName": "walkthrough.pdf", "notes": ""}],
        }
    )

    assert len(result["nodes"]) == 3
    assert len(result["edges"]) == 2
    assert result["nodes"][1]["nodeType"] == "manual-data-entry"
    assert result["nodes"][2]["waitMinutes"] == 30
    assert result["bottlenecks"][0]["nodeKey"] == "copy-details-to-excel"


def test_analysis_fallback_reads_csv_evidence(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    evidence = SimpleUploadedFile(
        "order-to-quotation.csv",
        (
            b"step,actor,application,active_minutes,wait_minutes\n"
            b"Receive request,Sales,WhatsApp,5,0\n"
            b"Copy request details,Sales,Excel,12,0\n"
            b"Wait for approval,Manager,Email,3,60\n"
        ),
        content_type="text/csv",
    )

    result = analyze_workflow(
        {
            "project": {"name": "Order to quote", "description": ""},
            "artifacts": [{"originalName": evidence.name, "notes": ""}],
        },
        [evidence],
    )

    assert len(result["nodes"]) == 3
    assert result["nodes"][1]["application"] == "Excel"
    assert result["nodes"][1]["durationMinutes"] == 12
    assert result["nodes"][2]["actor"] == "Manager"
    assert result["nodes"][2]["waitMinutes"] == 60
    assert result["summary"].endswith("order-to-quotation.csv.")


def test_bottleneck_detection_prioritizes_manual_reentry():
    bottlenecks = detect_bottlenecks(sample_nodes(), sample_edges())

    assert bottlenecks[0]["nodeKey"] == "copy-to-excel"
    assert bottlenecks[0]["score"] == 88
    assert any(item["nodeKey"] == "wait-for-approval" for item in bottlenecks)


def test_simulation_reduces_time_and_manual_work():
    result = simulate_workflow(
        {
            "nodes": sample_nodes(),
            "edges": sample_edges(),
            "bottlenecks": [
                {"nodeKey": "copy-to-excel", "score": 88},
                {"nodeKey": "wait-for-approval", "score": 72},
            ],
            "assumptions": {"dailyItems": 40, "availableEmployees": 2, "workingMinutesPerDay": 480},
        }
    )

    assert result["proposed"]["processingMinutes"] < result["baseline"]["processingMinutes"]
    assert result["proposed"]["waitingMinutes"] < result["baseline"]["waitingMinutes"]
    assert result["proposed"]["manualSteps"] == 2
    assert result["proposed"]["dailyCapacity"] > result["baseline"]["dailyCapacity"]


def test_blueprint_keeps_approval_human_and_automates_reentry():
    result = build_blueprint(
        {
            "project": {"name": "Order to quote"},
            "analysis": {
                "nodes": sample_nodes(),
                "edges": sample_edges(),
                "bottlenecks": [
                    {
                        "nodeKey": "copy-to-excel",
                        "title": "Copy request to Excel",
                        "score": 88,
                        "reason": "Manual re-entry",
                        "suggestedAutomation": "Synchronize structured data",
                    },
                    {
                        "nodeKey": "wait-for-approval",
                        "title": "Wait for approval",
                        "score": 72,
                        "reason": "Approval wait",
                        "suggestedAutomation": "Route and track the approval",
                    },
                ],
            },
        }
    )

    proposed = {node["nodeKey"]: node for node in result["proposedNodes"]}
    assert proposed["copy-to-excel"]["manual"] is False
    assert proposed["wait-for-approval"]["manual"] is True
    assert len(result["implementationPhases"]) == 3


def test_blueprint_uses_only_verified_review_rules():
    result = build_blueprint(
        {
            "project": {"name": "Order to quote"},
            "analysis": {
                "nodes": sample_nodes(),
                "edges": sample_edges(),
                "bottlenecks": [],
                "clarificationQuestions": [
                    {
                        "question": "Which approval rule applies?",
                        "answer": "This long answer was not verified.",
                        "verified": False,
                    }
                ],
            },
        }
    )

    assert "This long answer was not verified" not in result["overview"]


def test_verify_clarification_answers_updates_approval_bottleneck():
    from services.workflow_analysis import verify_clarification_answers

    nodes = sample_nodes()
    bottlenecks = [
        {
            "nodeKey": "wait-for-approval",
            "title": "Wait for approval",
            "score": 72,
            "reason": "Approval wait",
            "suggestedAutomation": "Route and track the approval",
        }
    ]
    clarification_questions = [
        {
            "question": "Which step requires a manager or customer approval?",
            "answer": "Discounts above 10% require the sales manager.",
        },
        {
            "question": "What exceptions occur most often in this workflow?",
            "answer": "Requested inventory is not available in ERP.",
        },
    ]

    result = verify_clarification_answers(
        {
            "nodes": nodes,
            "edges": sample_edges(),
            "bottlenecks": bottlenecks,
            "clarificationQuestions": clarification_questions,
        }
    )

    verified_questions = result["clarificationQuestions"]
    assert len(verified_questions) == 2
    assert verified_questions[0]["verified"] is True
    assert "Approval threshold" in verified_questions[0]["feedback"]
    assert verified_questions[1]["verified"] is True

    updated_bottlenecks = result["bottlenecks"]
    approval_b = next(b for b in updated_bottlenecks if b["nodeKey"] == "wait-for-approval")
    assert "Discounts above 10%" in approval_b["suggestedAutomation"]


def test_bottleneck_score_scales_when_time_reduced():
    nodes_original = [
        {
            "nodeKey": "excel-step",
            "title": "Copy data to Excel",
            "actor": "Sales",
            "application": "Excel",
            "durationMinutes": 12,
            "waitMinutes": 0,
            "manual": True,
            "nodeType": "manual-data-entry",
        }
    ]
    nodes_reduced = [
        {
            "nodeKey": "excel-step",
            "title": "Copy data to Excel",
            "actor": "Sales",
            "application": "Excel",
            "durationMinutes": 5,
            "waitMinutes": 0,
            "manual": True,
            "nodeType": "manual-data-entry",
        }
    ]
    b_orig = detect_bottlenecks(nodes_original, [])
    b_red = detect_bottlenecks(nodes_reduced, [])

    assert len(b_orig) == 1
    assert len(b_red) == 1
    assert b_orig[0]["score"] == 88
    assert b_red[0]["score"] < 88
    assert b_red[0]["score"] == 67


