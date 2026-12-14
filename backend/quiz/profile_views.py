import json

from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_http_methods

from .models import Player, Profile
from .views import error


@require_http_methods(["GET", "PUT"])
def profile(request):
    if not request.user.is_authenticated:
        return error("Please log in.", 401)
    item, _ = Profile.objects.get_or_create(user=request.user)
    if request.method == "PUT":
        try:
            bio = json.loads(request.body)["bio"].strip()
        except (ValueError, KeyError, TypeError, AttributeError):
            return error("Invalid bio.")
        if len(bio) > 200:
            return error("Bio must be 200 characters or fewer.")
        item.bio = bio
        item.save()
    return JsonResponse({"bio": item.bio})


@require_GET
def history(request):
    if not request.user.is_authenticated:
        return error("Please log in.", 401)
    played = Player.objects.filter(
        user=request.user, game__finished_at__isnull=False
    ).select_related("game__quiz").order_by("-game__finished_at")
    return JsonResponse({"games": [{
        "id": p.id,
        "title": p.game.quiz.title,
        "date": p.game.finished_at,
        "score": p.score,
        "rank": p.game.players.filter(score__gt=p.score).count() + 1,
    } for p in played]})