from rest_framework.response import Response
from rest_framework.views import APIView

from api.serializers.example import ExampleSerializer
from services.example import analyze_text


class ExampleView(APIView):
    def post(self, request):
        serializer = ExampleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        result = analyze_text(serializer.validated_data["text"])
        return Response({"message": "Text analyzed successfully", "result": result})
