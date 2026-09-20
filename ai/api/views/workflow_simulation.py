from rest_framework.response import Response
from rest_framework.views import APIView

from api.serializers.workflow_simulation import WorkflowSimulationSerializer
from services.workflow_simulation import simulate_workflow


class WorkflowSimulationView(APIView):
    def post(self, request):
        serializer = WorkflowSimulationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        result = simulate_workflow(serializer.validated_data)
        return Response({"message": "Workflow simulated successfully", "result": result})
