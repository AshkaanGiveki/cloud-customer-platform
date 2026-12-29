import uuid


class RequestIDMiddleware:
    """Attach a non-sensitive correlation id to every request and response."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        candidate = request.headers.get('X-Request-ID', '')
        try:
            request_id = str(uuid.UUID(candidate))
        except (ValueError, AttributeError):
            request_id = str(uuid.uuid4())
        request.request_id = request_id
        response = self.get_response(request)
        response['X-Request-ID'] = request_id
        return response
