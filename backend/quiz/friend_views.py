import json

from django.contrib.auth.models import User
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_http_methods

from .models import Friendship, Profile
from .views import error


@require_http_methods(["GET", "POST"])
def friends(request):
    me = request.user
    if not me.is_authenticated:
        return error("Please log in.", 401)
    if request.method == "POST":
        try:
            name = json.loads(request.body)["username"].strip()
        except (ValueError, KeyError, TypeError, AttributeError):
            return error("Enter a username.")
        other = User.objects.filter(username__iexact=name).first()
        if other is None or other == me:
            return error("No other user has that name.")
        link = Friendship.objects.filter(
            Q(sender=me, receiver=other) | Q(sender=other, receiver=me)).first()
        if link is None:
            Friendship.objects.get_or_create(sender=me, receiver=other)
        elif link.receiver == me and not link.accepted:
            link.accepted = True
            link.save()
        else:
            return error("You're already friends or a request is pending.")
    data = {"friends": [], "incoming": [], "outgoing": []}
    for link in Friendship.objects.filter(Q(sender=me) | Q(receiver=me)):
        other = link.receiver if link.sender == me else link.sender
        item = {"id": link.id, "name": other.username}
        if link.accepted:
            profile = Profile.objects.filter(user=other).first()
            data["friends"].append({**item, "bio": profile.bio if profile else ""})
        else:
            data["incoming" if link.receiver == me else "outgoing"].append(item)
    return JsonResponse(data)


@require_http_methods(["PUT", "DELETE"])
def friend_detail(request, link_id):
    me = request.user
    if not me.is_authenticated:
        return error("Please log in.", 401)
    if request.method == "PUT":  # only the receiver can accept
        link = get_object_or_404(Friendship, id=link_id, receiver=me)
        link.accepted = True
        link.save()
    else:
        link = get_object_or_404(Friendship, Q(sender=me) | Q(receiver=me), id=link_id)
        link.delete()
    return JsonResponse({"ok": True})