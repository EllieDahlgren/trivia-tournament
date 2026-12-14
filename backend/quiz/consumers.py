from datetime import timedelta

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from .models import Answer, Game, Player

import random

from django.conf import settings

def choice_order(game, question):
    order = [0, 1, 2, 3]
    random.Random(f"{settings.SECRET_KEY}-{game.id}-{question.id}").shuffle(order)
    return order

class GameConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.user = self.scope["user"]
        code = self.scope["url_route"]["kwargs"]["code"].upper()
        self.game_id = await self.join_game(code) if self.user.is_authenticated else None
        if self.game_id is None:
            await self.close()
            return
        self.group = f"game_{code}"
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept()
        await self.broadcast()

    async def disconnect(self, close_code):
        if hasattr(self, "group"):
            await self.channel_layer.group_discard(self.group, self.channel_name)

    async def receive_json(self, content):
        kind = content.get("type") if isinstance(content, dict) else None
        if kind == "NEXT_QUESTION":
            await self.next_question()
            await self.broadcast()
        elif kind == "ANSWER_SUBMIT":
            await self.submit(content.get("number"), content.get("choice"))
            await self.broadcast()
        elif kind == "SYNC":
            await self.game_update({})
        elif kind == "TOGGLE_TEACHER":
            await self.toggle_teacher()
            await self.broadcast()

    async def broadcast(self):
        await self.channel_layer.group_send(self.group, {"type": "game.update"})

    async def game_update(self, event):
        await self.send_json(await self.state())

    @database_sync_to_async
    def join_game(self, code):
        game = Game.objects.select_related("quiz").filter(code=code).first()
        if game is None:
            return None
        is_host = game.quiz.owner_id == self.user.id
        if not is_host and not game.players.filter(user=self.user).exists():
            if game.current >= 0:  # no new players after the start
                return None
            Player.objects.get_or_create(game=game, user=self.user)
        return game.id

    def is_open(self, game, question):
        answered = Answer.objects.filter(question=question, player__game=game).count()
        return timezone.now() < game.ends_at and answered < game.players.count()

    @database_sync_to_async
    def next_question(self):
        with transaction.atomic():
            game = Game.objects.select_for_update().get(id=self.game_id)
            if game.quiz.owner_id != self.user.id or not game.players.exists():
                return
            questions = list(game.quiz.questions.order_by("id"))
            if game.current >= len(questions):
                return
            if game.current >= 0 and self.is_open(game, questions[game.current]):
                return
            game.current += 1
            if game.current < len(questions):
                limit = questions[game.current].time_limit
                game.ends_at = timezone.now() + timedelta(seconds=limit)
            else:
                game.finished_at = timezone.now()
            game.save()

    @database_sync_to_async
    def submit(self, number, choice):
        if type(choice) is not int or not 0 <= choice <= 3:
            return
        with transaction.atomic():
            game = Game.objects.select_for_update().get(id=self.game_id)
            player = game.players.filter(user=self.user).first()
            questions = list(game.quiz.questions.order_by("id"))
            if player is None or number != game.current or not 0 <= game.current < len(questions):
                return
            question = questions[game.current]
            choice = choice_order(game, question)[choice]
            left = (game.ends_at - timezone.now()).total_seconds()
            if left <= 0:
                return
            _, created = Answer.objects.get_or_create(
                player=player, question=question, defaults={"choice": choice}
            )
            if created and choice == question.correct_index:
                points = 500 + int(500 * left / question.time_limit)
                Player.objects.filter(id=player.id).update(score=F("score") + points)

    @database_sync_to_async
    def state(self):
        game = Game.objects.select_related("quiz").get(id=self.game_id)
        questions = list(game.quiz.questions.order_by("id"))
        players = game.players.select_related("user").order_by("-score", "id")
        data = {"title": game.quiz.title, "isHost": game.quiz.owner_id == self.user.id}
        scores = [{"name": p.user.username, "score": p.score} for p in players]
        data["isPlayer"] = any(p.user_id == self.user.id for p in players)
        if game.current < 0:
            return {**data, "type": "LOBBY_STATE", "scores": scores}
        if game.current >= len(questions):
            return {**data, "type": "GAME_OVER", "scores": scores}
        question = questions[game.current]
        if not self.is_open(game, question):
            return {**data, "type": "SCORE_SYNC", "scores": scores,
                    "answer": question.choices[question.correct_index],
                    "last": game.current == len(questions) - 1}
        return {**data, "type": "QUESTION", "number": game.current,
                "total": len(questions), "text": question.text, "choices": [question.choices[i] for i in choice_order(game, question)],
                "secondsLeft": (game.ends_at - timezone.now()).total_seconds(),
                "answered": Answer.objects.filter(question=question, player__user=self.user,
                                                  player__game=game).exists()}

    @database_sync_to_async
    def toggle_teacher(self):
        with transaction.atomic():
            game = Game.objects.select_for_update().get(id=self.game_id)
            if game.quiz.owner_id != self.user.id or game.current >= 0:
                return
            player, created = Player.objects.get_or_create(game=game, user=self.user)
            if not created:
                player.delete()