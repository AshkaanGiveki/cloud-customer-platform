from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None
    data = response.data
    if isinstance(data, dict):
        details = dict(data)
        message = str(data.get('detail') or 'درخواست نامعتبر است.')
    else:
        details = {'detail': data}
        message = str(data)
    request = context.get('request')
    request_id = getattr(request, 'request_id', None)
    code = {400:'validation_error',401:'authentication_required',403:'permission_denied',404:'not_found',405:'method_not_allowed',429:'rate_limited'}.get(response.status_code, 'api_error')
    response.data = {**details, 'code':code, 'message':message, 'details':details, **({'request_id':request_id} if request_id else {})}
    return response
