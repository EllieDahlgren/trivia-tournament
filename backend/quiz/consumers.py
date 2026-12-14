from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from .models import Game, Player


class GameConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.user = self.scope["user"]
        code = self.scope["url_route"]["kwargs"]["code"].upper()
        self.game = await self.join_game(code) if self.user.is_authenticated else None
        if self.game is None:
            await self.close()
            return
        self.group = f"game_{self.game.code}"
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept()
        await self.channel_layer.group_send(self.group, {"type": "lobby.update"})

    async def disconnect(self, close_code):
        if hasattr(self, "group"):
            await self.channel_layer.group_discard(self.group, self.channel_name)

    async def lobby_update(self, event):
        await self.send_json({
            "type": "LOBBY_STATE",
            "title": self.game.quiz.title,
            "isHost": self.game.quiz.owner_id == self.user.id,
            "players": await self.player_names(),
        })

    @database_sync_to_async
    def join_game(self, code):
        game = Game.objects.select_related("quiz").filter(code=code).first()
        if game and game.quiz.owner_id != self.user.id:
            Player.objects.get_or_create(game=game, user=self.user)
        return game

    @database_sync_to_async
    def player_names(self):
        return list(self.game.players.order_by("id").values_list("user__username", flat=True))