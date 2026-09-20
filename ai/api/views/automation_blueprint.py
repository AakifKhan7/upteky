from rest_framework.response import Response
from rest_framework.views import APIView

from api.serializers.automation_blueprint import AutomationBlueprintSerializer
from services.automation_blueprint import build_blueprint


class AutomationBlueprintView(APIView):
    def post(self, request):
        serializer = AutomationBlueprintSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        result = build_blueprint(serializer.validated_data)
        return Response({"message": "Automation blueprint created successfully", "result": result})
