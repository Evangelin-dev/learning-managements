
from decimal import Decimal

from rest_framework import serializers

from courses.models import Course
from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    course_id = serializers.IntegerField(source="course.id", read_only=True)
    title = serializers.CharField(source="course.title", read_only=True)
    slug = serializers.CharField(source="course.slug", read_only=True)
    original_price = serializers.IntegerField(
        source="course.price", read_only=True
    )
    final_price = serializers.SerializerMethodField()
    discount_amount = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "course_id",
            "title",
            "slug",
            "original_price",
            "final_price",
            "discount_amount",
            "added_at",
        ]

    def get_final_price(self, obj):
        price = obj.course.price
        discount_price = obj.course.discount_price

        if 0 < discount_price < price:
            return discount_price

        return price

    def get_discount_amount(self, obj):
        return obj.course.price - self.get_final_price(obj)


class CartSerializer(serializers.ModelSerializer):
    items = serializers.SerializerMethodField()
    total_items = serializers.SerializerMethodField()
    total_original_price = serializers.SerializerMethodField()
    total_discount = serializers.SerializerMethodField()
    total_payable = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = [
            "id",
            "items",
            "total_items",
            "total_original_price",
            "total_discount",
            "total_payable",
            "created_at",
            "updated_at",
        ]

    def get_items(self, obj):
        items = obj.items.select_related("course").filter(
            course__status=Course.Status.PUBLISHED
        )
        return CartItemSerializer(items, many=True).data

    def _get_items(self, obj):
        return list(
            obj.items.select_related("course").filter(
                course__status=Course.Status.PUBLISHED
            )
        )

    def get_total_items(self, obj):
        return len(self._get_items(obj))

    def get_total_original_price(self, obj):
        return sum(item.course.price for item in self._get_items(obj))

    def get_total_discount(self, obj):
        return sum(
            item.course.price
            - CartItemSerializer().get_final_price(item)
            for item in self._get_items(obj)
        )

    def get_total_payable(self, obj):
        return sum(
            CartItemSerializer().get_final_price(item)
            for item in self._get_items(obj)
        )
