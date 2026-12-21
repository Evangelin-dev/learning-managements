
from django.urls import path

from courses.views import (
    AdminCourseDetailView,
    AdminCourseListCreateView,
    AdminCourseThumbnailConfirmView,
    AdminCourseThumbnailUploadView,
    AdminDoubtDetailView,
    AdminDoubtListView,
    AdminFlagshipCourseView,
    AdminLessonCreateView,
    AdminLessonDetailView,
    AdminLessonReorderView,
    AdminLessonVideoCreateView,
    AdminVideoPresignedUploadView,
    AdminLessonVideoDetailView,
    AdminGenerateCaptionsView,
    AdminGenerateCaptionsPreviewView,
    CourseDetailView,
    CourseListView,
    FlagshipCoursePublicView,
    DoubtReplyCreateView,
    DoubtReplyDeleteView,
    DoubtThreadDeleteView,
    LessonDoubtListCreateView,
    MarkLessonCompleteView,
    LessonVideoStreamView,
    LessonVideoHLSView,
    ToggleLessonBookmarkView,
)

app_name = "courses"

urlpatterns = [
    # Public course APIs
    path("", CourseListView.as_view(), name="course-list"),
    path(
        "flagship/",
        FlagshipCoursePublicView.as_view(),
        name="flagship-course",
    ),

    # Admin flagship selection
    path(
        "admin/flagship/",
        AdminFlagshipCourseView.as_view(),
        name="admin-flagship-course",
    ),

    # Admin course management
    path(
        "admin/courses/",
        AdminCourseListCreateView.as_view(),
        name="admin-course-list",
    ),
    path(
        "admin/courses/<int:pk>/",
        AdminCourseDetailView.as_view(),
        name="admin-course-detail",
    ),

    # Admin course thumbnail upload
    path(
        "admin/courses/<int:course_id>/thumbnail-upload/",
        AdminCourseThumbnailUploadView.as_view(),
        name="admin-course-thumbnail-upload",
    ),
    path(
        "admin/courses/<int:course_id>/thumbnail-confirm/",
        AdminCourseThumbnailConfirmView.as_view(),
        name="admin-course-thumbnail-confirm",
    ),

    # Admin lessons
    path(
        "admin/courses/<int:course_id>/lessons/",
        AdminLessonCreateView.as_view(),
        name="admin-lesson-create",
    ),
    path(
        "admin/courses/<int:course_id>/lessons/reorder/",
        AdminLessonReorderView.as_view(),
        name="admin-lesson-reorder",
    ),
    path(
        "admin/lessons/<int:pk>/",
        AdminLessonDetailView.as_view(),
        name="admin-lesson-detail",
    ),

    # Admin videos
    path(
        "admin/lessons/<int:lesson_id>/videos/",
        AdminLessonVideoCreateView.as_view(),
        name="admin-video-create",
    ),
    path(
        "admin/lessons/<int:lesson_id>/videos/presign/",
        AdminVideoPresignedUploadView.as_view(),
        name="admin-video-presign",
    ),
    path(
        "admin/videos/<int:pk>/",
        AdminLessonVideoDetailView.as_view(),
        name="admin-video-detail",
    ),
    path(
        "admin/videos/<int:pk>/generate-captions/",
        AdminGenerateCaptionsView.as_view(),
        name="admin-video-generate-captions",
    ),
    path(
        "admin/generate-captions-preview/",
        AdminGenerateCaptionsPreviewView.as_view(),
        name="admin-generate-captions-preview",
    ),

    # Admin doubts
    path(
        "admin/doubts/",
        AdminDoubtListView.as_view(),
        name="admin-doubt-list",
    ),
    path(
        "admin/doubts/<int:pk>/",
        AdminDoubtDetailView.as_view(),
        name="admin-doubt-detail",
    ),

    # Student lesson APIs
    path(
        "videos/<int:pk>/stream/",
        LessonVideoStreamView.as_view(),
        name="lesson-video-stream",
    ),
    path(
        "videos/<int:pk>/hls/<path:subpath>",
        LessonVideoHLSView.as_view(),
        name="video-hls",
    ),
    path(
        "lessons/<int:lesson_id>/complete/",
        MarkLessonCompleteView.as_view(),
        name="lesson-complete",
    ),
    path(
        "lessons/<int:lesson_id>/bookmark/",
        ToggleLessonBookmarkView.as_view(),
        name="lesson-bookmark",
    ),
    path(
        "lessons/<int:lesson_id>/doubts/",
        LessonDoubtListCreateView.as_view(),
        name="lesson-doubts",
    ),

    # Doubt APIs
    path(
        "doubts/<int:thread_id>/",
        DoubtThreadDeleteView.as_view(),
        name="doubt-delete",
    ),
    path(
        "doubts/<int:thread_id>/reply/",
        DoubtReplyCreateView.as_view(),
        name="doubt-reply",
    ),
    path(
        "doubt-replies/<int:reply_id>/",
        DoubtReplyDeleteView.as_view(),
        name="doubt-reply-delete",
    ),

    # Course detail (keep last)
    path(
        "<slug:slug>/",
        CourseDetailView.as_view(),
        name="course-detail",
    ),
]
