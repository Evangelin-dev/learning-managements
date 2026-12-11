from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, urlsplit

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient

from courses.models import Course, Lesson, LessonVideo
from learning.models import Enrollment
from users.models import User


class ProtectedLessonVideoTests(TestCase):
    def setUp(self):
        self.course = Course.objects.create(
            slug="locked-course",
            title="Locked course",
            status=Course.Status.PUBLISHED,
        )
        self.lesson = Lesson.objects.create(
            course=self.course,
            title="Lesson one",
            is_published=True,
        )
        self.video = LessonVideo.objects.create(
            lesson=self.lesson,
            title="Video one",
            video_url="https://videos.example.test/lesson.mp4",
            is_published=True,
        )
        self.user = User.objects.create_user(
            email="student@example.test",
            full_name="Student",
            password="StrongPassword123!",
        )
        self.client = APIClient()

    def test_public_course_response_does_not_expose_video_sources(self):
        response = self.client.get(
            reverse("courses:course-detail", args=[self.course.slug])
        )

        self.assertEqual(response.status_code, 200)
        video = response.data["lessons"][0]["videos"][0]
        self.assertEqual(video["video_src"], "")
        self.assertEqual(video["video_url"], "")
        self.assertIsNone(video["video_file"])

    def test_only_active_enrollment_can_stream_video_ranges(self):
        Enrollment.objects.create(
            user=self.user,
            course_id=self.course.slug,
            course_title=self.course.title,
        )
        self.client.force_authenticate(self.user)
        course_response = self.client.get(
            reverse("courses:course-detail", args=[self.course.slug])
        )
        stream_url = course_response.data["lessons"][0]["videos"][0]["video_src"]
        self.assertTrue(stream_url)
        stream_path = urlsplit(stream_url).path
        token = parse_qs(urlsplit(stream_url).query)["token"][0]

        with TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                self.video.video_url = ""
                self.video.video_file.save(
                    "lesson.mp4",
                    SimpleUploadedFile("lesson.mp4", b"0123456789", content_type="video/mp4"),
                    save=True,
                )
                response = self.client.get(
                    stream_path,
                    {"token": token},
                    HTTP_RANGE="bytes=2-5",
                )
                response_content = b"".join(response.streaming_content)

        self.assertEqual(response.status_code, 206)
        self.assertEqual(response_content, b"2345")
        self.assertEqual(response["Content-Range"], "bytes 2-5/10")

        Enrollment.objects.filter(user=self.user).update(
            access_status=Enrollment.AccessStatus.REVOKED
        )
        denied = self.client.get(
            stream_path,
            {"token": token},
        )
        self.assertEqual(denied.status_code, 403)
