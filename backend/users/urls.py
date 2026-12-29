from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from users.views import (
    AdminUserDetailView,
    AdminUserListView,
    AdminLoginView,
    ConfirmPasswordResetOTPView,
    LoginView,
    MeView,
    RegisterView,
    RequestLoginOTPView,
    RequestPasswordResetOTPView,
    RequestSignupOTPView,
    VerifyLoginOTPView,
    VerifySignupOTPView,
)

app_name = "users"

urlpatterns = [
    path("admin/login/", AdminLoginView.as_view(), name="admin-login"),
    path("register/", RegisterView.as_view(), name="register"),
    path("register/request-otp/", RequestSignupOTPView.as_view(), name="register-request-otp"),
    path("register/verify-otp/", VerifySignupOTPView.as_view(), name="register-verify-otp"),
    path("password-reset/request-otp/", RequestPasswordResetOTPView.as_view(), name="password-reset-request-otp"),
    path("password-reset/confirm/", ConfirmPasswordResetOTPView.as_view(), name="password-reset-confirm"),
    path("login/", LoginView.as_view(), name="login"),
    path("login/request-otp/", RequestLoginOTPView.as_view(), name="login-request-otp"),
    path("login/verify-otp/", VerifyLoginOTPView.as_view(), name="login-verify-otp"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("me/", MeView.as_view(), name="me"),
    path("", AdminUserListView.as_view(), name="user-list"),
    path("<int:pk>/", AdminUserDetailView.as_view(), name="user-detail"),
]
