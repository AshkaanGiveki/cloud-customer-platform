from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.db.models.functions import Lower

class UserManager(BaseUserManager):
    use_in_migrations = True
    def create_user(self, email, password=None, **extra):
        if not email: raise ValueError('Email is required')
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password); user.save(using=self._db); return user
    def create_superuser(self, email, password=None, **extra):
        extra.setdefault('is_staff', True); extra.setdefault('is_superuser', True); extra.setdefault('role', 'admin')
        if not extra['is_staff'] or not extra['is_superuser']: raise ValueError('Superuser must be staff and superuser')
        return self.create_user(email,password,**extra)

class User(AbstractUser):
    username=None
    email=models.EmailField(unique=True)
    role=models.CharField(max_length=20, choices=[('admin','Admin'),('customer','Customer')],default='customer')
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)
    USERNAME_FIELD='email'; REQUIRED_FIELDS=[]
    objects=UserManager()
    class Meta:
        constraints=[models.UniqueConstraint(Lower('email'),name='unique_user_email_ci'), models.CheckConstraint(condition=models.Q(role__in=['admin','customer']), name='user_valid_role')]

class Customer(models.Model):
    user=models.OneToOneField(User,null=True,blank=True,on_delete=models.SET_NULL,related_name='customer')
    full_name=models.CharField(max_length=150)
    email=models.EmailField()
    phone=models.CharField(max_length=30)
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)
    class Meta:
        constraints=[models.UniqueConstraint(Lower('email'),name='unique_customer_email_ci')]
        ordering=['-created_at','-id']

class Service(models.Model):
    class Type(models.TextChoices):
        VPS='vps','VPS'
        CLOUD='cloud_server','Cloud server'
        OTHER='other','Other'
    class Status(models.TextChoices):
        ACTIVE='active','Active'
        SUSPENDED='suspended','Suspended'
    customer=models.ForeignKey(Customer,on_delete=models.PROTECT,related_name='services')
    name=models.CharField(max_length=150)
    service_type=models.CharField(max_length=30,choices=Type.choices)
    status=models.CharField(max_length=20,choices=Status.choices,default=Status.ACTIVE)
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)
    class Meta:
        ordering=['-created_at','-id']
        indexes=[models.Index(fields=['customer','-created_at'],name='service_cust_created_idx')]
        constraints=[models.CheckConstraint(condition=models.Q(status__in=['active','suspended']),name='service_valid_status'),models.CheckConstraint(condition=models.Q(service_type__in=['vps','cloud_server','other']),name='service_valid_type')]

class ServiceStatusHistory(models.Model):
    service=models.ForeignKey(Service,on_delete=models.PROTECT,related_name='history')
    changed_by=models.ForeignKey(User,null=True,on_delete=models.SET_NULL)
    previous_status=models.CharField(max_length=20,choices=Service.Status.choices)
    new_status=models.CharField(max_length=20,choices=Service.Status.choices)
    changed_at=models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering=['-changed_at','-id']
        indexes=[models.Index(fields=['service','-changed_at'],name='history_service_time_idx')]
        constraints=[models.CheckConstraint(condition=models.Q(previous_status__in=['active','suspended']),name='history_valid_previous'), models.CheckConstraint(condition=models.Q(new_status__in=['active','suspended']),name='history_valid_new')]
