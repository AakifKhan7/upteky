import json

from rest_framework import serializers


class WorkflowAnalysisSerializer(serializers.Serializer):
    payload = serializers.JSONField()
    files = serializers.ListField(
        child=serializers.FileField(),
        required=False,
        allow_empty=True,
        max_length=10,
    )

    def validate_payload(self, value):
        if isinstance(value, str):
            try:
                value = json.loads(value)
            except json.JSONDecodeError as error:
                raise serializers.ValidationError("Payload must contain valid JSON") from error
        if not isinstance(value, dict):
            raise serializers.ValidationError("Payload must be an object")
        project = value.get("project")
        artifacts = value.get("artifacts")
        if not isinstance(project, dict) or not project.get("name"):
            raise serializers.ValidationError("Project name is required")
        if not isinstance(artifacts, list) or not artifacts:
            raise serializers.ValidationError("At least one artifact is required")
        return value
