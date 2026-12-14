from django.db.models.functions import Greatest, Least
from django.contrib.auth.models import User
from django.db import models
import secrets

class Quiz(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE)
    title = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)
    is_public = models.BooleanField(default=False)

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
    current = models.SmallIntegerField(default=-1)  # -1 means still in the lobby
    ends_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    host = models.ForeignKey(User, on_delete=models.CASCADE, related_name="+", null=True)


class Player(models.Model):
    game = models.ForeignKey(Game, on_delete=models.CASCADE, related_name="players")
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    score = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["game", "user"], name="one_player_per_game")]

class Answer(models.Model):
    player = models.ForeignKey(Player, on_delete=models.CASCADE)
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    choice = models.PositiveSmallIntegerField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["player", "question"], name="one_answer")]

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    bio = models.CharField(max_length=200, blank=True)

class Friendship(models.Model):
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="+")
    receiver = models.ForeignKey(User, on_delete=models.CASCADE, related_name="+")
    accepted = models.BooleanField(default=False)

    class Meta:
        constraints = [models.UniqueConstraint(
            Least("sender", "receiver"), Greatest("sender", "receiver"),
            name="one_friendship")]

class Invite(models.Model):
    game = models.ForeignKey(Game, on_delete=models.CASCADE)
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="+")
    receiver = models.ForeignKey(User, on_delete=models.CASCADE, related_name="+")

    class Meta:
        constraints = [models.UniqueConstraint(fields=["game", "receiver"], name="one_invite")]