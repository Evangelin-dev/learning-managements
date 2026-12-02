from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class UsersApiTests(APITestCase):
    def test_register_and_me_flow(self):
        register_url = reverse("users:register")
        res = self.client.post(
            register_url,
            {
                "email": "ananya.k@gmail.com",
                "full_name": "Ananya Krishnan",
                "password": "StrongPassword123!",
                "phone": "+91 98400 11223",
                "city": "Chennai",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["user"]["role"], User.Role.STUDENT)
        self.assertEqual(res.data["user"]["initials"], "AK")
        access = res.data["tokens"]["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        me_res = self.client.get(reverse("users:me"))
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["email"], "ananya.k@gmail.com")

        patch_res = self.client.patch(
            reverse("users:me"),
            {"city": "Bengaluru"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["city"], "Bengaluru")

    def test_login_rejects_inactive_user(self):
        user = User.objects.create_user(
            email="inactive@example.com",
            full_name="Inactive User",
            password="StrongPassword123!",
            status=User.Status.INACTIVE,
            is_active=False,
        )
        res = self.client.post(
            reverse("users:login"),
            {"email": user.email, "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_only_user_list_and_update(self):
        student = User.objects.create_user(
            email="student@example.com",
            full_name="Student One",
            password="StrongPassword123!",
        )
        admin_user = User.objects.create_user(
            email="admin@example.com",
            full_name="Admin User",
            password="StrongPassword123!",
            role=User.Role.ADMIN,
            is_staff=True,
        )

        # Student cannot list all users
        student_login = self.client.post(
            reverse("users:login"),
            {"email": student.email, "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {student_login.data['tokens']['access']}"
        )
        forbidden = self.client.get(reverse("users:user-list"))
        self.assertEqual(forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Admin can list, search, and deactivate user
        admin_login = self.client.post(
            reverse("users:login"),
            {"email": admin_user.email, "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {admin_login.data['tokens']['access']}"
        )
        list_res = self.client.get(reverse("users:user-list"), {"q": "Student"})
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data), 1)

        update_res = self.client.patch(
            reverse("users:user-detail", args=[student.id]),
            {"status": User.Status.INACTIVE},
            format="json",
        )
        self.assertEqual(update_res.status_code, status.HTTP_200_OK)
        student.refresh_from_db()
        self.assertEqual(student.status, User.Status.INACTIVE)
        self.assertFalse(student.is_active)
