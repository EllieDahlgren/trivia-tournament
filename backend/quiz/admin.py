from django.contrib import admin

from .models import Game, Player, Question, Quiz


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "created_at")
    search_fields = ("title", "owner__username")


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("text", "quiz")


@admin.register(Game)
class GameAdmin(admin.ModelAdmin):
    list_display = ("code", "quiz", "finished_at")


@admin.register(Player)
class PlayerAdmin(admin.ModelAdmin):
    list_display = ("user", "game", "score")