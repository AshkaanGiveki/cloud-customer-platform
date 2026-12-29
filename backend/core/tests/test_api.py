from django.test import TestCase
from rest_framework.test import APIClient
from core.models import User, Customer, Service, ServiceStatusHistory

class AccessTests(TestCase):
    def setUp(self):
        self.admin=User.objects.create_user(email='admin@example.com',password='test-password',role='admin')
        self.user_a=User.objects.create_user(email='a@example.com',password='test-password')
        self.user_b=User.objects.create_user(email='b@example.com',password='test-password')
        self.a=Customer.objects.create(user=self.user_a,full_name='الف',email='a@example.com',phone='09120000000')
        self.b=Customer.objects.create(user=self.user_b,full_name='ب',email='b@example.com',phone='09120000001')
        self.service=Service.objects.create(customer=self.b,name='سرور',service_type='vps')
        self.client=APIClient()
    def test_customer_isolation(self):
        self.client.force_authenticate(self.user_a)
        self.assertEqual(self.client.get(f'/api/v1/customers/{self.a.pk}/').status_code,200)
        self.assertEqual(self.client.get(f'/api/v1/customers/{self.b.pk}/').status_code,404)
        self.assertEqual(self.client.get(f'/api/v1/services/{self.service.pk}/').status_code,404)
        self.assertEqual(self.client.get('/api/v1/customers/').status_code,403)
        self.assertEqual(self.client.patch(f'/api/v1/services/{self.service.pk}/status/',{'status':'suspended'},format='json').status_code,403)
    def test_admin_status_and_history_are_idempotent(self):
        self.client.force_authenticate(self.admin)
        url=f'/api/v1/services/{self.service.pk}/status/'
        for _ in range(2): self.assertEqual(self.client.patch(url,{'status':'suspended'},format='json').status_code,200)
        self.service.refresh_from_db(); self.assertEqual(self.service.status,'suspended')
        self.assertEqual(ServiceStatusHistory.objects.count(),1)
        self.assertEqual(self.client.patch(url,{'status':'bad'},format='json').status_code,400)
    def test_duplicate_email(self):
        self.client.force_authenticate(self.admin)
        r=self.client.post('/api/v1/customers/',{'full_name':'ج','email':'A@example.com','phone':'09121111111'},format='json')
        self.assertEqual(r.status_code,400)
    def test_session_login_requires_csrf(self):
        client=APIClient(enforce_csrf_checks=True)
        r=client.post('/api/v1/auth/login/',{'email':self.admin.email,'password':'test-password'},format='json')
        self.assertEqual(r.status_code,403)
        client.get('/api/v1/auth/csrf/')
        token=client.cookies['csrftoken'].value
        r=client.post('/api/v1/auth/login/',{'email':self.admin.email,'password':'test-password'},format='json',HTTP_X_CSRFTOKEN=token)
        self.assertEqual(r.status_code,200)
        self.assertEqual(client.get('/api/v1/auth/me/').status_code,200)
