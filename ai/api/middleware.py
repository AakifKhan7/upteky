from django.conf import settings
from django.http import JsonResponse

OPEN_PATHS = {"/health"}


class ServiceTokenMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.rstrip("/") not in OPEN_PATHS and request.method != "OPTIONS":
            secret = settings.AI_SERVICE_SECRET
            if not secret or request.headers.get("X-Service-Token") != secret:
                return JsonResponse({"message": "Invalid service token"}, status=401)

        return self.get_response(request)
