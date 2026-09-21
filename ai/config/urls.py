from django.urls import path

from api.views.example import ExampleView
from api.views.health import HealthView
from api.views.workflow_analysis import WorkflowAnalysisView, WorkflowAnalysisVerifyReviewView
from api.views.workflow_simulation import WorkflowSimulationView
from api.views.automation_blueprint import AutomationBlueprintView

urlpatterns = [
    path("health", HealthView.as_view(), name="health"),
    path("examples/analyze", ExampleView.as_view(), name="example-analyze"),
    path("workflow-analyses/verify-review", WorkflowAnalysisVerifyReviewView.as_view(), name="workflow-analyses-verify-review"),
    path("workflow-analyses", WorkflowAnalysisView.as_view(), name="workflow-analyses"),
    path("workflow-simulations", WorkflowSimulationView.as_view(), name="workflow-simulations"),
    path("automation-blueprints", AutomationBlueprintView.as_view(), name="automation-blueprints"),
]

