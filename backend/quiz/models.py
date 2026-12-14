from django.contrib.auth.models import User
from django.db import models
import secrets

class Quiz(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE)
    title = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

class Question(models.Model):
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="questions")
    text = models.CharField(max_length=200)
    choices = models.JSONField()
    correct_index = models.PositiveSmallIntegerField()
    time_limit = models.PositiveSmallIntegerField(default=20)

def new_code():
    return "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(6))

class Game(models.Model):
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE)
    code = models.CharField(max_length=6, unique=True, default=new_code)


class Player(models.Model):
    game = models.ForeignKey(Game, on_delete=models.CASCADE, related_name="players")
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    score = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["game", "user"], name="one_player_per_game")]