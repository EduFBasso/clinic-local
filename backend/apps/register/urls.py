from django.urls import path, include
from rest_framework.routers import DefaultRouter

from apps.clients.views import ClientViewSet, ClientBasicViewSet
from .professional_views import ProfessionalViewSet, ProfessionalBasicViewSet

router = DefaultRouter()
router.register(r'clients', ClientViewSet, basename='client')
router.register(r'clients-basic', ClientBasicViewSet, basename='client-basic')
router.register(r'professionals', ProfessionalViewSet)
router.register(r'professionals-basic', ProfessionalBasicViewSet, basename='professional-basic')

urlpatterns = [
    path('', include(router.urls)),
]
