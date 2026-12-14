import json
import re

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from django.core.cache import cache


def error(message, status=400):
    return JsonResponse({"error": message}, status=status)


def read_credentials(request):
    try:
        data = json.loads(request.body)
        username, password = data["username"], data["password"]
    except (ValueError, KeyError, TypeError):
        return None
    if not isinstance(username, str) or not isinstance(password, str):
        return None
    return username.strip(), password


def user_data(user):
    return {"id": user.id, "username": user.username, "isAdmin": user.is_staff}


@require_GET
@ensure_csrf_cookie
def me(request):
    user = request.user
    return JsonResponse({"user": user_data(user) if user.is_authenticated else None})


@require_POST
def register(request):
    credentials = read_credentials(request)
    if credentials is None:
        return error("Username and password are required.")
    username, password = credentials
    if not re.fullmatch(r"[A-Za-z0-9_]{3,25}", username):
        return error("Username must be 3-25 letters, numbers, or underscores.")
    if User.objects.filter(username__iexact=username).exists():
        return error("That username is taken.", 409)
    try:
        validate_password(password, User(username=username))
        user = User.objects.create_user(username=username, password=password)
    except ValidationError as e:
        return error(" ".join(e.messages))
    except IntegrityError:
        return error("That username is taken.", 409)
    login(request, user)
    return JsonResponse({"user": user_data(user)}, status=201)


@require_POST
def login_view(request):
    credentials = read_credentials(request)
    if credentials is None:
        return error("Username and password are required.")
    username, password = credentials
    key = f"login:{request.META.get('REMOTE_ADDR')}:{username.lower()[:25]}"
    tries = cache.get(key, 0)
    if tries >= 5:
        return error("Too many attempts. Try again in 5 minutes.", 429)
    user = authenticate(request, username=username, password=password)
    if user is None:
        cache.set(key, tries + 1, 300)
        return error("Invalid username or password.", 401)
    cache.delete(key)
    login(request, user)
    return JsonResponse({"user": user_data(user)})


@require_POST
def logout_view(request):
    logout(request)
    return JsonResponse({"user": None})