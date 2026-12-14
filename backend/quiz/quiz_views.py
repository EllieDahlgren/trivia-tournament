import json

from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_http_methods

from .models import Game, Player, Question, Quiz
from .views import error


def text(value, limit):
    if not isinstance(value, str) or not 0 < len(value.strip()) <= limit:
        raise ValueError
    return value.strip()


def number(value, low, high):
    if type(value) is not int or not low <= value <= high:
        raise ValueError
    return value


def read_quiz(request):
    try:
        data = json.loads(request.body)
        title = text(data["title"], 100)
        if not 1 <= len(data["questions"]) <= 50:
            return None
        questions = []
        for q in data["questions"]:
            if not isinstance(q["choices"], list) or len(q["choices"]) != 4:
                return None
            questions.append({
                "text": text(q["text"], 200),
                "choices": [text(c, 100) for c in q["choices"]],
                "correct_index": number(q["correct_index"], 0, 3),
                "time_limit": number(q["time_limit"], 5, 60),
            })
        is_public = data.get("is_public") is True
    except (ValueError, KeyError, TypeError):
        return None
    return title, questions, is_public


def save_quiz(quiz, title, questions, is_public):
    with transaction.atomic():
        quiz.title = title
        quiz.is_public = is_public
        quiz.save()
        quiz.questions.all().delete()
        Question.objects.bulk_create(Question(quiz=quiz, **q) for q in questions)


def quiz_data(quiz):
    fields = ("text", "choices", "correct_index", "time_limit")
    return {
        "id": quiz.id,
        "title": quiz.title,
        "is_public": quiz.is_public,
        "questions": list(quiz.questions.order_by("id").values(*fields)),
    }


@require_http_methods(["GET", "POST"])
def quiz_list(request):
    if not request.user.is_authenticated:
        return error("Please log in.", 401)
    if request.method == "GET":
        found = Quiz.objects.filter(
            title__icontains=request.GET.get("q", "")).order_by("-created_at")
        mine = found.filter(owner=request.user).values("id", "title", "is_public")
        others = found.filter(is_public=True).exclude(owner=request.user)
        return JsonResponse({
            "quizzes": list(mine),
            "public": [{"id": q.id, "title": q.title, "author": q.owner.username}
                       for q in others.select_related("owner")[:50]],
        })
    cleaned = read_quiz(request)
    if cleaned is None:
        return error("Check the title and questions.")
    quiz = Quiz(owner=request.user)
    save_quiz(quiz, *cleaned)
    return JsonResponse(quiz_data(quiz), status=201)


@require_http_methods(["GET", "PUT", "DELETE"])
def quiz_detail(request, quiz_id):
    if not request.user.is_authenticated:
        return error("Please log in.", 401)
    # Only the owner can see the answers, edit, or delete
    quiz = get_object_or_404(Quiz, id=quiz_id, owner=request.user)
    if request.method == "DELETE":
        quiz.delete()
        return JsonResponse({"deleted": True})
    if request.method == "PUT":
        cleaned = read_quiz(request)
        if cleaned is None:
            return error("Check the title and questions.")
        save_quiz(quiz, *cleaned)
    return JsonResponse(quiz_data(quiz))


@require_http_methods(["POST"])
def create_game(request, quiz_id):
    if not request.user.is_authenticated:
        return error("Please log in.", 401)
    quiz = get_object_or_404(
        Quiz, Q(owner=request.user) | Q(is_public=True), id=quiz_id)
    game = Game.objects.create(quiz=quiz, host=request.user)
    Player.objects.create(game=game, user=request.user)
    return JsonResponse({"code": game.code}, status=201)