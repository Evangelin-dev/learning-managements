from django.urls import path

from courses.views import (
    AdminCourseDetailView,
    AdminCourseListCreateView,
    AdminDoubtDetailView,
    AdminDoubtListView,
    AdminLessonCreateView,
    AdminLessonDetailView,
    AdminLessonReorderView,
    AdminLessonVideoCreateView,
    AdminLessonVideoDetailView,
    AdminGenerateCaptionsView,
    AdminGenerateCaptionsPreviewView,
    CourseDetailView,
    CourseListView,
    DoubtReplyCreateView,
    DoubtReplyDeleteView,
    DoubtThreadDeleteView,
    LessonDoubtListCreateView,
    MarkLessonCompleteView,
    ToggleLessonBookmarkView,
)

app_name = "courses"

urlpatterns = [
    path("", CourseListView.as_view(), name="course-list"),
    path("admin/courses/", AdminCourseListCreateView.as_view(), name="admin-course-list"),
    path("admin/courses/<int:pk>/", AdminCourseDetailView.as_view(), name="admin-course-detail"),
    path("admin/courses/<int:course_id>/lessons/", AdminLessonCreateView.as_view(), name="admin-lesson-create"),
    path("admin/courses/<int:course_id>/lessons/reorder/", AdminLessonReorderView.as_view(), name="admin-lesson-reorder"),
    path("admin/lessons/<int:pk>/", AdminLessonDetailView.as_view(), name="admin-lesson-detail"),
    path("admin/lessons/<int:lesson_id>/videos/", AdminLessonVideoCreateView.as_view(), name="admin-video-create"),
    path("admin/videos/<int:pk>/", AdminLessonVideoDetailView.as_view(), name="admin-video-detail"),
    path("admin/videos/<int:pk>/generate-captions/", AdminGenerateCaptionsView.as_view(), name="admin-video-generate-captions"),
    path("admin/generate-captions-preview/", AdminGenerateCaptionsPreviewView.as_view(), name="admin-generate-captions-preview"),
    path("admin/doubts/", AdminDoubtListView.as_view(), name="admin-doubt-list"),
    path("admin/doubts/<int:pk>/", AdminDoubtDetailView.as_view(), name="admin-doubt-detail"),
    path("lessons/<int:lesson_id>/complete/", MarkLessonCompleteView.as_view(), name="lesson-complete"),
    path("lessons/<int:lesson_id>/bookmark/", ToggleLessonBookmarkView.as_view(), name="lesson-bookmark"),
    path("lessons/<int:lesson_id>/doubts/", LessonDoubtListCreateView.as_view(), name="lesson-doubts"),
    path("doubts/<int:thread_id>/", DoubtThreadDeleteView.as_view(), name="doubt-delete"),
    path("doubts/<int:thread_id>/reply/", DoubtReplyCreateView.as_view(), name="doubt-reply"),
    path("doubt-replies/<int:reply_id>/", DoubtReplyDeleteView.as_view(), name="doubt-reply-delete"),
    path("<slug:slug>/", CourseDetailView.as_view(), name="course-detail"),
]
