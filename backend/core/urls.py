from django.urls import path
from . import views
urlpatterns=[
 path('auth/csrf/',views.CSRFView.as_view()),path('auth/login/',views.LoginView.as_view()),path('auth/me/',views.MeView.as_view()),path('auth/logout/',views.LogoutView.as_view()),
 path('customers/',views.CustomerList.as_view()),path('customers/<int:pk>/',views.CustomerDetail.as_view()),path('customers/<int:customer_id>/services/',views.CustomerServices.as_view()),
 path('services/',views.ServiceList.as_view()),path('services/<int:pk>/',views.ServiceDetail.as_view()),path('services/<int:pk>/status/',views.ChangeStatus.as_view()),path('services/<int:pk>/status-history/',views.HistoryList.as_view()),
]
