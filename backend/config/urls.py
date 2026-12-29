from django.urls import include, path
from drf_spectacular.views import SpectacularJSONAPIView
from .docs import SwaggerUIView
from rest_framework.permissions import IsAuthenticated
urlpatterns = [path('api/v1/schema.json', SpectacularJSONAPIView.as_view(permission_classes=[IsAuthenticated]), name='api-schema'), path('api/v1/docs/', SwaggerUIView.as_view(), name='api-docs'), path('api/v1/',include('core.urls'))]
