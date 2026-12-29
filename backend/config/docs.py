from django.http import HttpResponse
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema


class SwaggerUIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(exclude=True)
    def get(self, request):
        html = """<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>Cloud CRM API</title><link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head><body><main id="swagger-ui"></main><script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script><script>window.onload=()=>SwaggerUIBundle({url:'/api/v1/schema.json',dom_id:'#swagger-ui',persistAuthorization:true});</script></body></html>"""
        return HttpResponse(html, content_type='text/html; charset=utf-8')

