import json

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, override_settings


def test_health_is_public():
    response = Client().get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@override_settings(AI_SERVICE_SECRET="test-secret")
def test_example_requires_service_token():
    response = Client().post("/examples/analyze", {"text": "hello"}, content_type="application/json")

    assert response.status_code == 401
    assert response.json()["message"] == "Invalid service token"


@override_settings(AI_SERVICE_SECRET="test-secret")
def test_example_returns_deterministic_result():
    response = Client().post(
        "/examples/analyze",
        {"text": "Hello hello, world!"},
        content_type="application/json",
        headers={"X-Service-Token": "test-secret"},
    )

    assert response.status_code == 200
    assert response.json()["result"] == {
        "normalizedText": "hello hello world",
        "wordCount": 3,
        "uniqueWordCount": 2,
    }


@override_settings(AI_SERVICE_SECRET="test-secret")
def test_workflow_endpoints_require_service_token():
    client = Client()

    for path in [
        "/workflow-analyses",
        "/workflow-analyses/verify-review",
        "/workflow-simulations",
        "/automation-blueprints",
    ]:
        response = client.post(path, {}, content_type="application/json")
        assert response.status_code == 401


@override_settings(AI_SERVICE_SECRET="test-secret")
def test_workflow_simulation_endpoint_returns_metrics():
    response = Client().post(
        "/workflow-simulations",
        {
            "nodes": [
                {
                    "nodeKey": "manual-entry",
                    "title": "Manual entry",
                    "actor": "Sales",
                    "application": "Excel",
                    "durationMinutes": 20,
                    "waitMinutes": 10,
                    "manual": True,
                }
            ],
            "edges": [],
            "bottlenecks": [{"nodeKey": "manual-entry", "score": 90}],
            "assumptions": {"dailyItems": 30, "availableEmployees": 2, "workingMinutesPerDay": 480},
        },
        content_type="application/json",
        headers={"X-Service-Token": "test-secret"},
    )

    assert response.status_code == 200
    assert response.json()["result"]["proposed"]["processingMinutes"] == 7.0


@override_settings(AI_SERVICE_SECRET="test-secret")
def test_workflow_analysis_accepts_multipart_json_payload(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    response = Client().post(
        "/workflow-analyses",
        {
            "payload": json.dumps(
                {
                    "project": {
                        "name": "Order to quote",
                        "description": "Receive a request, then copy it into Excel, then wait for approval.",
                    },
                    "artifacts": [{"originalName": "steps.csv", "notes": ""}],
                }
            ),
            "files": SimpleUploadedFile("steps.csv", b"step\nreceive request", content_type="text/csv"),
        },
        headers={"X-Service-Token": "test-secret"},
    )

    assert response.status_code == 200
    assert len(response.json()["result"]["nodes"]) == 3


@override_settings(AI_SERVICE_SECRET="test-secret")
def test_verify_review_endpoint_returns_verified_feedback(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    response = Client().post(
        "/workflow-analyses/verify-review",
        {
            "nodes": [
                {
                    "nodeKey": "wait-for-approval",
                    "title": "Wait for approval",
                    "nodeType": "approval",
                    "manual": True,
                }
            ],
            "edges": [],
            "bottlenecks": [
                {
                    "nodeKey": "wait-for-approval",
                    "title": "Wait for approval",
                    "score": 70,
                    "reason": "Approval delay",
                    "suggestedAutomation": "Track approval",
                }
            ],
            "clarificationQuestions": [
                {
                    "question": "Which step requires approval?",
                    "answer": "Discounts above 10% need manager approval.",
                }
            ],
        },
        content_type="application/json",
        headers={"X-Service-Token": "test-secret"},
    )

    assert response.status_code == 200
    result = response.json()["result"]
    assert result["clarificationQuestions"][0]["verified"] is True
    assert "Discounts above 10%" in result["bottlenecks"][0]["suggestedAutomation"]


@override_settings(AI_SERVICE_SECRET="test-secret")
def test_verify_review_endpoint_rejects_invalid_payload():
    response = Client().post(
        "/workflow-analyses/verify-review",
        {
            "nodes": [],
            "clarificationQuestions": [{"question": "Approval rule?", "answer": "x" * 4001}],
        },
        content_type="application/json",
        headers={"X-Service-Token": "test-secret"},
    )

    assert response.status_code == 400
    assert "nodes" in response.json()
    assert "clarificationQuestions" in response.json()

