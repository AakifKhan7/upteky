from rest_framework import serializers


class ExampleSerializer(serializers.Serializer):
    text = serializers.CharField(allow_blank=False, max_length=10000)
