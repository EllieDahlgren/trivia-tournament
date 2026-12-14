from django.contrib.auth.models import User
from django.db import models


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