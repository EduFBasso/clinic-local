"""Authentication and authorization settings for local-only mode."""
from datetime import timedelta

from decouple import config

from ._helpers import DEBUG

LOCAL_SIMPLE_AUTH: bool = config("LOCAL_SIMPLE_AUTH", default=True, cast=bool)
LOCAL_PROF_NAME: str = config("PROF_NAME", default="", cast=str)
LOCAL_PROF_EMAIL: str = config("PROF_EMAIL", default="", cast=str)

# === Django REST Framework ===

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        # Keep device-aware auth available, but local mode bypasses strict checks.
        'apps.register.auth_device.JWTDeviceAuthentication',
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ),
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ] if not DEBUG else [
        'rest_framework.renderers.JSONRenderer',
        'rest_framework.renderers.BrowsableAPIRenderer',
    ],
}

# === JWT (SimpleJWT) ===

_default_access_days = 30 if LOCAL_SIMPLE_AUTH else 1
_default_refresh_days = 90 if LOCAL_SIMPLE_AUTH else 7

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(
        days=config("ACCESS_TOKEN_LIFETIME_DAYS", default=_default_access_days, cast=int)
    ),
    "REFRESH_TOKEN_LIFETIME": timedelta(
        days=config("REFRESH_TOKEN_LIFETIME_DAYS", default=_default_refresh_days, cast=int)
    ),
    "ROTATE_REFRESH_TOKENS": False,
    "BLACKLIST_AFTER_ROTATION": False,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

# === Sessões de Dispositivo ===

MAX_ACTIVE_DEVICE_SESSIONS: int = config(
    "MAX_ACTIVE_DEVICE_SESSIONS", default=2, cast=int
)
DEVICE_SESSION_ENFORCEMENT: bool = config(
    "DEVICE_SESSION_ENFORCEMENT", default=not LOCAL_SIMPLE_AUTH, cast=bool
)
