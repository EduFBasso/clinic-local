"""Auth views e serializers relacionados a obtenção de token.

Mantido separado de JWTDeviceAuthentication (que agora está em auth_device.py)
para evitar import parcial durante a avaliação de DEFAULT_AUTHENTICATION_CLASSES.
"""
from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Professional
from .serializers import CustomTokenObtainPairSerializer

class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class LocalTokenBootstrapView(APIView):
    """Issues a JWT for local installs without password flow.

    Enabled only when LOCAL_SIMPLE_AUTH=True.
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        if not getattr(settings, 'LOCAL_SIMPLE_AUTH', False):
            return Response({'detail': 'Local simple auth is disabled.'}, status=status.HTTP_404_NOT_FOUND)

        preferred_email = str(getattr(settings, 'LOCAL_PROF_EMAIL', '') or '').strip().lower()
        queryset = Professional.objects.filter(is_active=True, is_superuser=False)
        user = None

        if preferred_email:
            user = queryset.filter(email__iexact=preferred_email).first()

        if user is None:
            user = queryset.order_by('id').first()

        if user is None:
            return Response(
                {'detail': 'Nenhum profissional ativo disponível para login local.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        refresh = RefreshToken.for_user(user)
        display_name = str(getattr(settings, 'LOCAL_PROF_NAME', '') or '').strip()

        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'local_mode': True,
                'professional': {
                    'id': user.id,
                    'first_name': display_name or user.first_name,
                    'last_name': user.last_name,
                    'display_name': display_name or user.display_name,
                    'email': user.email,
                    'register_number': user.register_number,
                    'specialty': user.specialty,
                    'ui_theme': getattr(user, 'ui_theme', None),
                },
            },
            status=status.HTTP_200_OK,
        )

__all__ = [
    'EmailTokenObtainPairView',
    'LocalTokenBootstrapView',
]

