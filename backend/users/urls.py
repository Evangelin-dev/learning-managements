from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from users.views import (
    AdminUserDetailView,
    AdminUserListView,
    LoginView,
    MeView,
    RegisterView,
    RequestSignupOTPView,
    VerifySignupOTPView,
)

app_name = "users"

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("register/request-otp/", RequestSignupOTPView.as_view(), name="register-request-otp"),
    path("register/verify-otp/", VerifySignupOTPView.as_view(), name="register-verify-otp"),
    path("login/", LoginView.as_view(), name="login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("me/", MeView.as_view(), name="me"),
    path("", AdminUserListView.as_view(), name="user-list"),
    path("<int:pk>/", AdminUserDetailView.as_view(), name="user-detail"),
]
