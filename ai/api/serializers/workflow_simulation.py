from rest_framework import serializers


class SimulationNodeSerializer(serializers.Serializer):
    nodeKey = serializers.CharField(max_length=120)
    title = serializers.CharField(max_length=240)
    actor = serializers.CharField(required=False, allow_blank=True, max_length=160)
    application = serializers.CharField(required=False, allow_blank=True, max_length=160)
    durationMinutes = serializers.FloatField(min_value=0)
    waitMinutes = serializers.FloatField(min_value=0)
    manual = serializers.BooleanField()


class SimulationAssumptionsSerializer(serializers.Serializer):
    dailyItems = serializers.IntegerField(min_value=1, max_value=100000)
    availableEmployees = serializers.IntegerField(min_value=1, max_value=10000)
    workingMinutesPerDay = serializers.IntegerField(min_value=60, max_value=1440)


class WorkflowSimulationSerializer(serializers.Serializer):
    nodes = SimulationNodeSerializer(many=True, allow_empty=False, max_length=100)
    edges = serializers.ListField(child=serializers.DictField(), required=False)
    bottlenecks = serializers.ListField(child=serializers.DictField(), required=False)
    assumptions = SimulationAssumptionsSerializer()
