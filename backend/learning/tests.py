from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from django.utils import timezone
from datetime import timedelta

from learning.models import AccessKey, Enrollment, PaymentOrder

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

    def test_expired_enrollment_is_hidden_and_revoked(self):
        enrollment = Enrollment.objects.create(
            user=self.user,
            course_id="ai-agentic",
            course_title="Share Market Mastery",
        )
        enrollment.expires_at = timezone.now() - timedelta(days=1)
        enrollment.save(update_fields=["expires_at"])

        Enrollment.objects.active()
        enrollment.refresh_from_db()
        self.assertEqual(enrollment.access_status, Enrollment.AccessStatus.EXPIRED)
        self.assertEqual(enrollment.expires_label, "Expired")

        response = self.client.get(reverse("learning:enrollments"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_disclaimer_is_mandatory_for_access_key_redemption(self):
        key = AccessKey.objects.create(
            code="VLY-TEST-KEY",
            course_id="ai-agentic",
            course_title="Share Market Mastery",
        )

        response = self.client.post(
            reverse("learning:redeem-key"),
            {"code": key.code, "disclaimer_accepted": False},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_disclaimer_acceptance_is_stored_on_redemption(self):
        key = AccessKey.objects.create(
            code="VLY-TEST-KEY",
            course_id="ai-agentic",
            course_title="Share Market Mastery",
        )

        response = self.client.post(
            reverse("learning:redeem-key"),
            {
                "code": key.code,
                "disclaimer_accepted": True,
                "disclaimer_version": "1.0",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        key.refresh_from_db()
        enrollment = Enrollment.objects.get(user=self.user, course_id="ai-agentic")
        order = PaymentOrder.objects.get(user=self.user, course_id="ai-agentic")

        self.assertTrue(key.disclaimer_accepted)
        self.assertIsNotNone(key.disclaimer_accepted_at)
        self.assertEqual(key.disclaimer_version, "1.0")
        self.assertTrue(enrollment.disclaimer_accepted)
        self.assertIsNotNone(enrollment.disclaimer_accepted_at)
        self.assertTrue(order.disclaimer_accepted)
        self.assertIsNotNone(order.disclaimer_accepted_at)
