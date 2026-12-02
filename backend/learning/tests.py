from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from learning.models import Enrollment, PaymentOrder

User = get_user_model()


class LearningApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="student@example.com",
            full_name="Student Test",
            password="StrongPassword123!",
        )
        login_res = self.client.post(
            reverse("users:login"),
            {"email": self.user.email, "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_res.data['tokens']['access']}"
        )

    def test_overview_enrollments_payments_and_support(self):
        Enrollment.objects.create(
            user=self.user,
            course_id="ai-agentic",
            course_title="Share Market Mastery: Zero to Confident Trader",
            progress=65,
            completed_lessons=31,
            total_lessons=48,
        )
        PaymentOrder.objects.create(
            order_id="ORD-10482",
            user=self.user,
            course_id="ai-agentic",
            course_title="Share Market Mastery: Zero to Confident Trader",
            amount=1999,
            discount=3000,
            status=PaymentOrder.Status.PAID,
            method="UPI",
            transaction_id="TXN8F21A9",
        )

        overview = self.client.get(reverse("learning:overview"))
        self.assertEqual(overview.status_code, status.HTTP_200_OK)
        self.assertEqual(overview.data["stats"]["enrolled_count"], 1)
        self.assertEqual(overview.data["stats"]["avg_progress"], 65)
        self.assertEqual(overview.data["stats"]["total_payments"], 1)

        enrollments = self.client.get(reverse("learning:enrollments"))
        self.assertEqual(enrollments.status_code, status.HTTP_200_OK)
        self.assertEqual(len(enrollments.data), 1)

        payments = self.client.get(reverse("learning:payments"))
        self.assertEqual(payments.status_code, status.HTTP_200_OK)
        self.assertEqual(payments.data[0]["order_id"], "ORD-10482")

        create_ticket = self.client.post(
            reverse("learning:support"),
            {
                "subject": "Video playback question",
                "category": "course",
                "message": "Lesson 4 stops loading at 2 minutes on mobile.",
            },
            format="json",
        )
        self.assertEqual(create_ticket.status_code, status.HTTP_201_CREATED)

        tickets = self.client.get(reverse("learning:support"))
        self.assertEqual(tickets.status_code, status.HTTP_200_OK)
        self.assertEqual(len(tickets.data), 1)
