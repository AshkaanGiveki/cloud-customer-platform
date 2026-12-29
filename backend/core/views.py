from django.contrib.auth import authenticate, login, logout
from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from hashlib import sha256
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect
from rest_framework import generics, permissions, status
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiParameter
from .models import Customer, Service, ServiceStatusHistory
from .serializers import CustomerSerializer, ServiceSerializer, StatusSerializer, HistorySerializer, LoginRequestSerializer, LoginResponseSerializer, UserInfoSerializer

class AdminOnly(permissions.BasePermission):
    def has_permission(self, request, view): return bool(request.user.is_authenticated and request.user.role == 'admin')

def customers_for(user):
    qs=Customer.objects.annotate(service_count=Count('services'))
    return qs if user.role=='admin' else qs.filter(user=user)

def services_for(user):
    qs=Service.objects.select_related('customer')
    return qs if user.role=='admin' else qs.filter(customer__user=user)

@method_decorator(ensure_csrf_cookie, name='dispatch')
class CSRFView(APIView):
    permission_classes=[permissions.AllowAny]
    @extend_schema(responses={204: None}, description='Set the CSRF cookie before login or other unsafe requests.')
    def get(self,request): return Response(status=status.HTTP_204_NO_CONTENT)

@method_decorator(csrf_protect, name='dispatch')
class LoginView(APIView):
    permission_classes=[permissions.AllowAny]
    authentication_classes=[]
    @extend_schema(request=LoginRequestSerializer, responses={200: LoginResponseSerializer}, description='Authenticate with an email and password; requires the CSRF cookie and header.')
    def post(self,request):
        email=str(request.data.get('email','')).strip().lower()
        password=request.data.get('password','')
        if not email or not isinstance(password,str) or not password: raise ValidationError({'detail':'ایمیل و رمز عبور الزامی است.'})
        identity = f"{request.META.get('REMOTE_ADDR','unknown')}:{email}"
        key = 'cloudcrm:login-failures:' + sha256(identity.encode()).hexdigest()
        failures = int(cache.get(key, 0) or 0)
        if failures >= 5:
            return Response({'detail':'تعداد تلاش‌های ناموفق بیش از حد مجاز است. بعداً دوباره تلاش کنید.'}, status=429, headers={'Retry-After':'900'})
        user=authenticate(request,email=email,password=password)
        if user is None:
            cache.set(key, failures + 1, timeout=900)
            return Response({'detail':'ایمیل یا رمز عبور نادرست است.'},status=400)
        cache.delete(key)
        login(request,user)
        return Response({'user': user_data(user)})

def user_data(user):
    return {'id':user.id,'email':user.email,'role':user.role,'customer_id':Customer.objects.filter(user=user).values_list('id',flat=True).first()}

class MeView(APIView):
    @extend_schema(responses=UserInfoSerializer)
    def get(self,request): return Response(user_data(request.user))
class LogoutView(APIView):
    @extend_schema(request=None, responses={204: None})
    def post(self,request): logout(request); return Response(status=204)

@extend_schema_view(get=extend_schema(parameters=[OpenApiParameter('search', str), OpenApiParameter('ordering', str)], description='Administrator customer directory.'))
class CustomerList(generics.ListCreateAPIView):
    serializer_class=CustomerSerializer
    permission_classes=[AdminOnly]
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False): return Customer.objects.none()
        qs=customers_for(self.request.user)
        term=self.request.query_params.get('search','').strip()[:150]
        if term: qs=qs.filter(Q(full_name__icontains=term)|Q(email__icontains=term)|Q(phone__icontains=term))
        ordering=self.request.query_params.get('ordering','-created_at')
        if ordering not in ['created_at','-created_at','full_name','-full_name']: raise ValidationError({'ordering':'ترتیب نامعتبر است.'})
        return qs.order_by(ordering,'id')
    def perform_create(self,serializer):
        try:
            with transaction.atomic(): serializer.save()
        except IntegrityError: raise ValidationError({'email':['این ایمیل قبلاً ثبت شده است.']})

class CustomerDetail(generics.RetrieveAPIView):
    serializer_class=CustomerSerializer
    def get_queryset(self): return Customer.objects.none() if getattr(self, 'swagger_fake_view', False) else customers_for(self.request.user)

@extend_schema_view(get=extend_schema(parameters=[OpenApiParameter('status', str), OpenApiParameter('service_type', str)]))
class CustomerServices(generics.ListCreateAPIView):
    serializer_class=ServiceSerializer
    def get_customer(self): return get_object_or_404(customers_for(self.request.user),pk=self.kwargs['customer_id'])
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False): return Service.objects.none()
        qs=services_for(self.request.user).filter(customer=self.get_customer())
        for field in ('status','service_type'):
            if self.request.query_params.get(field): qs=qs.filter(**{field:self.request.query_params[field]})
        return qs
    def create(self,request,*args,**kwargs):
        if request.user.role!='admin': return Response({'detail':'اجازه دسترسی ندارید.'},status=403)
        return super().create(request,*args,**kwargs)
    def perform_create(self,serializer):
        if 'customer_id' in self.request.data: raise ValidationError({'customer_id':'مشتری از آدرس مشخص می‌شود.'})
        serializer.save(customer=self.get_customer())

@extend_schema_view(get=extend_schema(parameters=[OpenApiParameter('search', str), OpenApiParameter('status', str), OpenApiParameter('service_type', str), OpenApiParameter('customer_id', int), OpenApiParameter('ordering', str)]))
class ServiceList(generics.ListAPIView):
    serializer_class=ServiceSerializer
    permission_classes=[AdminOnly]
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False): return Service.objects.none()
        qs=services_for(self.request.user)
        term=self.request.query_params.get('search','').strip()[:150]
        if term: qs=qs.filter(Q(name__icontains=term)|Q(customer__full_name__icontains=term))
        for field in ('status','service_type','customer_id'):
            value=self.request.query_params.get(field)
            if value:
                if field=='customer_id' and not value.isdecimal(): raise ValidationError({field:'شناسه نامعتبر است.'})
                qs=qs.filter(**{field:value})
        ordering=self.request.query_params.get('ordering','-created_at')
        if ordering not in ['created_at','-created_at','name','-name']: raise ValidationError({'ordering':'ترتیب نامعتبر است.'})
        return qs.order_by(ordering,'id')

class ServiceDetail(generics.RetrieveAPIView):
    serializer_class=ServiceSerializer
    def get_queryset(self): return Service.objects.none() if getattr(self, 'swagger_fake_view', False) else services_for(self.request.user)

class ChangeStatus(APIView):
    permission_classes=[AdminOnly]
    @extend_schema(request=StatusSerializer, responses={200: ServiceSerializer})
    def patch(self,request,pk):
        data=StatusSerializer(data=request.data); data.is_valid(raise_exception=True)
        with transaction.atomic():
            service=get_object_or_404(Service.objects.select_for_update(),pk=pk)
            before=service.status; after=data.validated_data['status']
            if before!=after:
                service.status=after; service.save(update_fields=['status','updated_at'])
                ServiceStatusHistory.objects.create(service=service,changed_by=request.user,previous_status=before,new_status=after)
        return Response(ServiceSerializer(service).data)

class HistoryList(generics.ListAPIView):
    serializer_class=HistorySerializer
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False): return ServiceStatusHistory.objects.none()
        service=get_object_or_404(services_for(self.request.user),pk=self.kwargs['pk'])
        return service.history.all()
