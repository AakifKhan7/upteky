from rest_framework import serializers


class AutomationBlueprintSerializer(serializers.Serializer):
    project = serializers.DictField()
    analysis = serializers.DictField()
    simulation = serializers.DictField(required=False, allow_null=True)

    def validate_project(self, value):
        if not value.get("name"):
            raise serializers.ValidationError("Project name is required")
        return value

    def validate_analysis(self, value):
        if not value.get("nodes"):
            raise serializers.ValidationError("Analysis nodes are required")
        return value
