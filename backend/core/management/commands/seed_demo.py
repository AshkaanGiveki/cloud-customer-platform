import os
from django.core.management.base import BaseCommand
from core.models import User, Customer, Service
class Command(BaseCommand):
    help='Create local demo data without changing existing records'
    def handle(self,*args,**kwargs):
        password=os.environ.get('DEMO_PASSWORD','local-demo-change-me')
        admin,created=User.objects.get_or_create(email='admin@example.test',defaults={'role':'admin','is_staff':True})
        if created: admin.set_password(password); admin.save()
        for i,name in enumerate(['آرمان رضایی','سارا محمدی','مهدی احمدی'],1):
            email=f'customer{i}@example.test'
            user,created=User.objects.get_or_create(email=email,defaults={'role':'customer'})
            if created: user.set_password(password); user.save()
            customer,_=Customer.objects.get_or_create(email=email,defaults={'user':user,'full_name':name,'phone':f'0912000000{i}'})
            if i<3 and not customer.services.exists():
                Service.objects.create(customer=customer,name='سرور وب‌سایت',service_type='vps',status='active')
                Service.objects.create(customer=customer,name='سرور پشتیبان',service_type='cloud_server',status='suspended')
        self.stdout.write('Demo records prepared; existing accounts unchanged.')
