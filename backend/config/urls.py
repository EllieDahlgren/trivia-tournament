from django.contrib import admin
from django.urls import path

from quiz import friend_views, invite_views, profile_views, quiz_views, views

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/me/", views.me),
    path("api/register/", views.register),
    path("api/login/", views.login_view),
    path("api/logout/", views.logout_view),
    path("api/quizzes/", quiz_views.quiz_list),
    path("api/quizzes/<int:quiz_id>/", quiz_views.quiz_detail),
    path("api/quizzes/<int:quiz_id>/host/", quiz_views.create_game),
    path("api/profile/", profile_views.profile),
    path("api/history/", profile_views.history),
    path("api/friends/", friend_views.friends),
    path("api/friends/<int:link_id>/", friend_views.friend_detail),
    path("api/games/<str:code>/invite/", invite_views.send_invite),
    path("api/invites/", invite_views.invites),
    path("api/invites/<int:invite_id>/", invite_views.dismiss),
]