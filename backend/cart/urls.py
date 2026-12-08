
from django.urls import path

from .views import (
    CartView,
    AddToCartView,
    RemoveCartItemView,
    ClearCartView,
)

urlpatterns = [
    path("", CartView.as_view(), name="cart-detail"),
    path("add/", AddToCartView.as_view(), name="cart-add"),
    path(
        "items/<int:item_id>/",
        RemoveCartItemView.as_view(),
        name="cart-remove",
    ),
    path("clear/", ClearCartView.as_view(), name="cart-clear"),
]
