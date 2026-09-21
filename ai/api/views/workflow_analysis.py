from rest_framework.response import Response
from rest_framework.views import APIView

from api.serializers.workflow_analysis import WorkflowAnalysisReviewSerializer, WorkflowAnalysisSerializer
from services.workflow_analysis import analyze_workflow, verify_clarification_answers


class WorkflowAnalysisView(APIView):
    def post(self, request):
        data = {
            "payload": request.data.get("payload", request.data),
            "files": request.FILES.getlist("files"),
        }
        serializer = WorkflowAnalysisSerializer(data=data)
        serializer.is_valid(raise_exception=True)

        result = analyze_workflow(
            serializer.validated_data["payload"],
            serializer.validated_data.get("files", []),
        )
        return Response({"message": "Workflow analyzed successfully", "result": result})


class WorkflowAnalysisVerifyReviewView(APIView):
    def post(self, request):
        serializer = WorkflowAnalysisReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = verify_clarification_answers(serializer.validated_data)
        return Response({"message": "Review verified successfully", "result": result})

