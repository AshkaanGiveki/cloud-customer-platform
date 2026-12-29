from rest_framework import serializers
from .models import Customer, Service, ServiceStatusHistory

class CustomerSerializer(serializers.ModelSerializer):
    service_count=serializers.IntegerField(read_only=True)
    class Meta:
        model=Customer
        fields=['id','full_name','email','phone','service_count','created_at','updated_at']
        read_only_fields=['id','created_at','updated_at']
    def validate_email(self,value):
        value=value.strip().lower()
        if Customer.objects.filter(email__iexact=value).exists(): raise serializers.ValidationError('این ایمیل قبلاً ثبت شده است.')
        return value
    def validate_phone(self,value):
        value=value.strip()
        if not value or any(not (c.isdigit() or c in '+- ()') for c in value): raise serializers.ValidationError('شماره تماس معتبر وارد کنید.')
        return value

class ServiceSerializer(serializers.ModelSerializer):
    customer_id=serializers.IntegerField(read_only=True)
    class Meta:
        model=Service
        fields=['id','customer_id','name','service_type','status','created_at','updated_at']
        read_only_fields=['id','customer_id','created_at','updated_at']

class StatusSerializer(serializers.Serializer):
    status=serializers.ChoiceField(choices=Service.Status.choices)

class HistorySerializer(serializers.ModelSerializer):
    changed_by_id=serializers.IntegerField(read_only=True,allow_null=True)
    class Meta:
        model=ServiceStatusHistory
        fields=['id','previous_status','new_status','changed_by_id','changed_at']

class LoginRequestSerializer(serializers.Serializer):
    email=serializers.EmailField()
    password=serializers.CharField(write_only=True,trim_whitespace=False)

class UserInfoSerializer(serializers.Serializer):
    id=serializers.IntegerField()
    email=serializers.EmailField()
    role=serializers.ChoiceField(choices=['admin','customer'])
    customer_id=serializers.IntegerField(allow_null=True)

class LoginResponseSerializer(serializers.Serializer):
    user=UserInfoSerializer()
