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
    def test_login_rate_limit_returns_429(self):
        from django.core.cache import cache
        client=APIClient(enforce_csrf_checks=True)
        client.get('/api/v1/auth/csrf/')
        token=client.cookies['csrftoken'].value
        for _ in range(5):
            self.assertEqual(client.post('/api/v1/auth/login/',{'email':self.admin.email,'password':'wrong'},format='json',HTTP_X_CSRFTOKEN=token).status_code,400)
        response=client.post('/api/v1/auth/login/',{'email':self.admin.email,'password':'wrong'},format='json',HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code,429)
        self.assertIn('Retry-After', response)
        cache.clear()
    def test_customer_cannot_create_service_or_access_history(self):
        self.client.force_authenticate(self.user_a)
        create=self.client.post(f'/api/v1/customers/{self.a.pk}/services/',{'name':'x','service_type':'vps','status':'active'},format='json')
        self.assertEqual(create.status_code,403)
        self.assertEqual(self.client.get(f'/api/v1/services/{self.service.pk}/status-history/').status_code,404)
    def test_admin_create_and_search_with_customer_id_protected(self):
        self.client.force_authenticate(self.admin)
        result=self.client.post('/api/v1/customers/',{'full_name':'نمونه تست','email':'new@example.test','phone':'09121111112'},format='json')
        self.assertEqual(result.status_code,201)
        cid=result.data['id']
        result=self.client.post(f'/api/v1/customers/{cid}/services/',{'name':'my vps','service_type':'vps','customer_id':self.b.pk},format='json')
        self.assertEqual(result.status_code,400)
        result=self.client.post(f'/api/v1/customers/{cid}/services/',{'name':'my vps','service_type':'vps'},format='json')
        self.assertEqual(result.status_code,201)
        self.assertEqual(result.data['customer_id'],cid)
        result=self.client.get('/api/v1/customers/?search=new@example.test')
        self.assertEqual(result.data['count'],1)
        self.assertEqual(result.data['results'][0]['service_count'],1)
    def test_invalid_inputs_and_unsupported_methods(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post('/api/v1/customers/',{'full_name':' ','email':'bad','phone':'abc'},format='json').status_code,400)
        self.assertEqual(self.client.get('/api/v1/customers/?ordering=password').status_code,400)
        self.assertEqual(self.client.delete(f'/api/v1/customers/{self.a.pk}/').status_code,405)
    def test_logout_revokes_session(self):
        client=APIClient(enforce_csrf_checks=True)
        client.get('/api/v1/auth/csrf/')
        token=client.cookies['csrftoken'].value
        self.assertEqual(client.post('/api/v1/auth/login/',{'email':self.admin.email,'password':'test-password'},format='json',HTTP_X_CSRFTOKEN=token).status_code,200)
        token=client.cookies['csrftoken'].value
        self.assertEqual(client.post('/api/v1/auth/logout/',{},format='json',HTTP_X_CSRFTOKEN=token).status_code,204)
        self.assertNotEqual(client.get('/api/v1/auth/me/').status_code,200)
    def test_openapi_schema_requires_auth_and_describes_routes(self):
        self.assertIn(self.client.get('/api/v1/schema.json').status_code, [401, 403])
        self.client.force_authenticate(self.admin)
        response=self.client.get('/api/v1/schema.json')
        self.assertEqual(response.status_code,200)
        self.assertIn('/api/v1/customers/',response.data['paths'])
        self.assertIn('/api/v1/services/{id}/status/',response.data['paths'])
        self.assertIn('patch',response.data['paths']['/api/v1/services/{id}/status/'])
        docs=self.client.get('/api/v1/docs/')
        self.assertEqual(docs.status_code,200)
        self.assertIn('swagger',docs.content.decode().lower())
    def test_failed_history_insert_rolls_back_status(self):
        from unittest.mock import patch
        self.client.force_authenticate(self.admin)
        with patch('core.views.ServiceStatusHistory.objects.create', side_effect=RuntimeError('simulated failure')):
            with self.assertRaises(RuntimeError):
                self.client.patch(f'/api/v1/services/{self.service.pk}/status/', {'status':'suspended'}, format='json')
        self.service.refresh_from_db()
        self.assertEqual(self.service.status, 'active')
        self.assertEqual(ServiceStatusHistory.objects.count(), 0)

    def test_customer_can_only_see_own_services_and_history(self):
        own=Service.objects.create(customer=self.a, name='خودم', service_type='vps')
        ServiceStatusHistory.objects.create(service=own, changed_by=self.admin, previous_status='active', new_status='suspended')
        self.client.force_authenticate(self.user_a)
        self.assertEqual(self.client.get(f'/api/v1/customers/{self.a.pk}/services/').data['count'], 1)
        self.assertEqual(self.client.get(f'/api/v1/services/{own.pk}/status-history/').data['count'], 1)
        self.assertEqual(self.client.get(f'/api/v1/customers/{self.b.pk}/services/').status_code, 404)

    def test_pagination_and_ordering(self):
        self.client.force_authenticate(self.admin)
        for n in range(22):
            Customer.objects.create(full_name=f'مشتری {n:02d}', email=f'bulk{n}@example.test', phone='09120000000')
        response=self.client.get('/api/v1/customers/?page_size=5&ordering=full_name')
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.data['count'],24)
        self.assertEqual(len(response.data['results']),5)
        self.assertTrue(response.data['next'])

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from django.db import close_old_connections, connections
from django.test import TransactionTestCase, skipUnlessDBFeature

class ConcurrentStatusTests(TransactionTestCase):
    @skipUnlessDBFeature('has_select_for_update')
    def test_parallel_updates_leave_a_consistent_history(self):
        admin=User.objects.create_user(email='parallel@example.test', password='test-password', role='admin')
        customer=Customer.objects.create(full_name='تست', email='parallel-customer@example.test', phone='09120000000')
        service=Service.objects.create(customer=customer, name='سرویس', service_type='vps')
        barrier=Barrier(2)
        def change(value):
            close_old_connections()
            try:
                client=APIClient(); client.force_authenticate(admin)
                barrier.wait(timeout=10)
                return client.patch(f'/api/v1/services/{service.pk}/status/', {'status':value}, format='json').status_code
            finally:
                # Each worker gets its own thread-local Django connection.  Closing
                # only obsolete connections is not enough for PostgreSQL: the test
                # runner may try to drop the database while these still exist.
                connections.close_all()
        with ThreadPoolExecutor(max_workers=2) as pool:
            responses=list(pool.map(change, ['suspended','active']))
        self.assertEqual(responses, [200,200])
        service.refresh_from_db()
        history=list(ServiceStatusHistory.objects.filter(service=service).order_by('changed_at','id').values_list('previous_status','new_status'))
        self.assertIn(history, [[('active','suspended')], [('active','suspended'),('suspended','active')]])
        self.assertEqual(service.status, history[-1][1])
