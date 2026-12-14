import json

from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .models import Friendship, Game, Invite
from .views import error


@require_POST
def send_invite(request, code):
    me = request.user
    if not me.is_authenticated:
        return error("Please log in.", 401)
    game = get_object_or_404(Game, code=code.upper(), current=-1)
    if game.quiz.owner != me and not game.players.filter(user=me).exists():
        return error("You aren't in this lobby.", 403)
    try:
        link_id = int(json.loads(request.body)["friend"])
    except (ValueError, KeyError, TypeError):
        return error("Invalid friend.")
    link = get_object_or_404(
        Friendship, Q(sender=me) | Q(receiver=me), id=link_id, accepted=True)
    friend = link.receiver if link.sender == me else link.sender
    Invite.objects.get_or_create(game=game, receiver=friend, defaults={"sender": me})
    return JsonResponse({"ok": True})


@require_GET
def invites(request):
    if not request.user.is_authenticated:
        return error("Please log in.", 401)
    items = Invite.objects.filter(receiver=request.user, game__current=-1).exclude(
        game__players__user=request.user).select_related("sender", "game__quiz")
    return JsonResponse({"invites": [
        {"id": i.id, "from": i.sender.username, "code": i.game.code, "title": i.game.quiz.title}
        for i in items]})


@require_http_methods(["DELETE"])
def dismiss(request, invite_id):
    if not request.user.is_authenticated:
        return error("Please log in.", 401)
    get_object_or_404(Invite, id=invite_id, receiver=request.user).delete()
    return JsonResponse({"ok": True})