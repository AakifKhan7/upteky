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


class WorkflowReviewNodeSerializer(serializers.Serializer):
    nodeKey = serializers.CharField(max_length=120)
    title = serializers.CharField(max_length=240)
    actor = serializers.CharField(required=False, allow_blank=True, max_length=160)
    application = serializers.CharField(required=False, allow_blank=True, max_length=160)
    durationMinutes = serializers.FloatField(required=False, min_value=0, default=0)
    waitMinutes = serializers.FloatField(required=False, min_value=0, default=0)
    manual = serializers.BooleanField(required=False, default=True)
    nodeType = serializers.CharField(required=False, max_length=100, default="human-task")


class WorkflowReviewEdgeSerializer(serializers.Serializer):
    sourceNodeKey = serializers.CharField(max_length=120)
    targetNodeKey = serializers.CharField(max_length=120)
    condition = serializers.CharField(required=False, allow_blank=True, max_length=500)


class WorkflowReviewBottleneckSerializer(serializers.Serializer):
    nodeKey = serializers.CharField(max_length=120)
    title = serializers.CharField(max_length=240)
    reason = serializers.CharField(max_length=2000)
    score = serializers.FloatField(min_value=0, max_value=100)
    suggestedAutomation = serializers.CharField(required=False, allow_blank=True, max_length=2000)


class WorkflowReviewQuestionSerializer(serializers.Serializer):
    question = serializers.CharField(max_length=1000)
    answer = serializers.CharField(required=False, allow_blank=True, max_length=4000)


class WorkflowAnalysisReviewSerializer(serializers.Serializer):
    nodes = WorkflowReviewNodeSerializer(many=True, allow_empty=False, max_length=100)
    edges = WorkflowReviewEdgeSerializer(many=True, required=False, max_length=200)
    bottlenecks = WorkflowReviewBottleneckSerializer(many=True, required=False, max_length=100)
    clarificationQuestions = WorkflowReviewQuestionSerializer(many=True, allow_empty=False, max_length=50)
