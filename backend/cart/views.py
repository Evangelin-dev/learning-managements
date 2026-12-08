
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from courses.models import Course
from .models import Cart, CartItem
from .serializers import CartSerializer


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get_cart(self, user):
        cart, _ = Cart.objects.get_or_create(user=user)
        return cart

    def get(self, request):
        cart = self.get_cart(request.user)
        return Response(CartSerializer(cart).data)


class AddToCartView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        course_id = request.data.get("course_id")

        if not course_id:
            return Response(
                {"error": "course_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        course = get_object_or_404(
            Course,
            id=course_id,
            status=Course.Status.PUBLISHED,
        )

        try:
            with transaction.atomic():
                cart, _ = Cart.objects.get_or_create(user=request.user)

                item, created = CartItem.objects.get_or_create(
                    cart=cart,
                    course=course,
                )
        except IntegrityError:
            cart = Cart.objects.get(user=request.user)
            item = CartItem.objects.get(cart=cart, course=course)
            created = False

        return Response(
            {
                "message": (
                    "Course added to cart."
                    if created
                    else "Course is already in your cart."
                ),
                "already_exists": not created,
                "cart": CartSerializer(
                    Cart.objects.prefetch_related("items__course").get(
                        pk=cart.pk
                    )
                ).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class RemoveCartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, item_id):
        cart = get_object_or_404(Cart, user=request.user)

        item = get_object_or_404(
            CartItem,
            id=item_id,
            cart=cart,
        )

        item.delete()

        return Response(
            {
                "message": "Course removed from cart.",
                "cart": CartSerializer(
                    Cart.objects.prefetch_related("items__course").get(
                        pk=cart.pk
                    )
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class ClearCartView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        cart = get_object_or_404(Cart, user=request.user)
        cart.items.all().delete()

        return Response(
            {
                "message": "Cart cleared successfully.",
                "cart": CartSerializer(cart).data,
            },
            status=status.HTTP_200_OK,
        )
