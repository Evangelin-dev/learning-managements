import {
  API_BASE_URL,
  clearSession,
  getStoredSession,
  refreshAccessToken,
  type AuthUser,
} from "@/lib/auth";
import type { PaymentOrderItem } from "@/lib/learning";

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const session = getStoredSession();
  if (!session?.tokens?.access) {
    throw new Error("Please log in to continue.");
  }

  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;

  const doFetch = (token: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {}),
      },
    });

  let res = await doFetch(session.tokens.access);
  if (res.status === 401 && session.tokens.refresh) {
    const nextAccess = await refreshAccessToken(session.tokens.refresh);
    if (nextAccess) {
      res = await doFetch(nextAccess);
    } else {
      clearSession();
      throw new Error("Session expired. Please log in again.");
    }
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail =
      (data && typeof data === "object" && "detail" in data && String(data.detail)) ||
      "Request failed.";
    throw new Error(detail);
  }
  return data as T;
}

// Users
export function fetchAdminUsers(params?: { q?: string; status?: string }): Promise<AuthUser[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  const query = qs.toString();
  return adminFetch<AuthUser[]>(`/api/users/${query ? `?${query}` : ""}`);
}

export function fetchAdminUser(id: string | number): Promise<AuthUser> {
  return adminFetch<AuthUser>(`/api/users/${id}/`);
}

export function updateAdminUser(
  id: string | number,
  payload: Partial<Pick<AuthUser, "full_name" | "phone" | "city" | "role" | "status">>,
): Promise<AuthUser> {
  return adminFetch<AuthUser>(`/api/users/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Orders
export type AdminOrderItem = PaymentOrderItem & {
  user: number;
  user_name: string;
  user_email: string;
};

export function fetchAdminOrders(params?: {
  q?: string;
  status?: string;
}): Promise<AdminOrderItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  const query = qs.toString();
  return adminFetch<AdminOrderItem[]>(`/api/learning/admin/orders/${query ? `?${query}` : ""}`);
}

export function fetchAdminOrder(orderId: string): Promise<AdminOrderItem> {
  return adminFetch<AdminOrderItem>(`/api/learning/admin/orders/${orderId}/`);
}

export function updateAdminOrder(
  orderId: string,
  payload: Partial<Pick<AdminOrderItem, "status">>,
): Promise<AdminOrderItem> {
  return adminFetch<AdminOrderItem>(`/api/learning/admin/orders/${orderId}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Support Tickets
export type AdminTicketItem = {
  id: number;
  user: number;
  user_name: string;
  user_email: string;
  subject: string;
  category: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  created_at: string;
  updated_at: string;
};

export function fetchAdminTickets(params?: {
  q?: string;
  status?: string;
}): Promise<AdminTicketItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  const query = qs.toString();
  return adminFetch<AdminTicketItem[]>(`/api/learning/admin/support/${query ? `?${query}` : ""}`);
}

export function updateAdminTicket(
  id: number,
  payload: { status: AdminTicketItem["status"] },
): Promise<AdminTicketItem> {
  return adminFetch<AdminTicketItem>(`/api/learning/admin/support/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Courses, Lessons & Videos
export type LessonVideoItem = {
  id: number;
  lesson: number;
  title: string;
  video_file: string | null;
  video_url: string;
  video_src: string;
  thumbnail_src?: string;
  duration_seconds: number;
  order: number;
  captions_vtt: string;
  is_published: boolean;
};

export type LessonItem = {
  id: number;
  course: number;
  title: string;
  order: number;
  is_published: boolean;
  videos: LessonVideoItem[];
  is_completed: boolean;
  is_bookmarked: boolean;
};

export type CourseItem = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  price: number;
  discount_price: number;
  status: "published" | "draft" | "archived";
  thumbnail_url: string;
  lessons: LessonItem[];
};

export function fetchAdminCourses(): Promise<CourseItem[]> {
  return adminFetch<CourseItem[]>("/api/courses/admin/courses/");
}

export function createAdminCourse(payload: {
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  price?: number;
  discount_price?: number;
}): Promise<CourseItem> {
  return adminFetch<CourseItem>("/api/courses/admin/courses/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminCourse(
  courseId: number,
  payload: Partial<
    Pick<
      CourseItem,
      "title" | "slug" | "subtitle" | "description" | "price" | "discount_price" | "status"
    >
  >,
): Promise<CourseItem> {
  return adminFetch<CourseItem>(`/api/courses/admin/courses/${courseId}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function uploadAdminCourseThumbnail(
  courseId: number,
  file: File,
): Promise<void> {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxSize = 5 * 1024 * 1024;

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only JPG, PNG and WEBP images are allowed.");
  }
  if (file.size === 0 || file.size > maxSize) {
    throw new Error("Thumbnail size must be between 1 byte and 5 MB.");
  }

  const uploadDetails = await adminFetch<{
    upload_url: string;
    fields: Record<string, string>;
    key: string;
  }>(`/api/courses/admin/courses/${courseId}/thumbnail-upload/`, {
    method: "POST",
    body: JSON.stringify({
      content_type: file.type,
      file_size: file.size,
    }),
  });

  const formData = new FormData();
  Object.entries(uploadDetails.fields).forEach(([key, value]) => {
    formData.append(key, value);
  });
  formData.append("file", file);

  const uploadResponse = await fetch(uploadDetails.upload_url, {
    method: "POST",
    body: formData,
  });
  if (!uploadResponse.ok) {
    throw new Error(
      "Image upload to S3 failed. Please check the S3 bucket CORS settings.",
    );
  }

  await adminFetch(`/api/courses/admin/courses/${courseId}/thumbnail-confirm/`, {
    method: "POST",
    body: JSON.stringify({ key: uploadDetails.key }),
  });
}

export function deleteAdminCourse(courseId: number): Promise<void> {
  return adminFetch<void>(`/api/courses/admin/courses/${courseId}/`, {
    method: "DELETE",
  });
}

export function createAdminLesson(
  courseId: number,
  payload: { title: string; is_published?: boolean },
): Promise<LessonItem> {
  return adminFetch<LessonItem>(`/api/courses/admin/courses/${courseId}/lessons/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminLesson(
  lessonId: number,
  payload: Partial<Pick<LessonItem, "title" | "order" | "is_published">>,
): Promise<LessonItem> {
  return adminFetch<LessonItem>(`/api/courses/admin/lessons/${lessonId}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminLesson(lessonId: number): Promise<void> {
  return adminFetch<void>(`/api/courses/admin/lessons/${lessonId}/`, {
    method: "DELETE",
  });
}

export function reorderAdminLessons(courseId: number, lessonIds: number[]): Promise<LessonItem[]> {
  return adminFetch<LessonItem[]>(`/api/courses/admin/courses/${courseId}/lessons/reorder/`, {
    method: "POST",
    body: JSON.stringify({ lesson_ids: lessonIds }),
  });
}

export type UploadProgress = {
  loaded: number;
  total: number;
  percent: number;
};

export function presignAdminLessonVideo(
  lessonId: number,
  filename: string,
  contentType: string,
): Promise<{ use_s3: boolean; upload_url?: string; key?: string }> {
  return adminFetch<{ use_s3: boolean; upload_url?: string; key?: string }>(
    `/api/courses/admin/lessons/${lessonId}/videos/presign/`,
    {
      method: "POST",
      body: JSON.stringify({ filename, content_type: contentType }),
    },
  );
}

export function uploadFileToS3WithProgress(
  uploadUrl: string,
  file: File,
  onProgress: (p: UploadProgress) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const onAbort = () => {
      xhr.abort();
      reject(new Error("Upload cancelled."));
    };
    if (signal) {
      if (signal.aborted) return onAbort();
      signal.addEventListener("abort", onAbort, { once: true });
    }
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) {
        onProgress({
          loaded: e.loaded,
          total: e.total,
          percent: Math.round((e.loaded / e.total) * 100),
        });
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`S3 upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error during direct S3 upload."));
    xhr.send(file);
  });
}

export function uploadAdminLessonVideo(
  lessonId: number,
  formData: FormData,
): Promise<LessonVideoItem> {
  return adminFetch<LessonVideoItem>(`/api/courses/admin/lessons/${lessonId}/videos/`, {
    method: "POST",
    body: formData,
  });
}

export function uploadAdminLessonVideoWithProgress(
  lessonId: number,
  formData: FormData,
  onProgress: (p: UploadProgress) => void,
  signal?: AbortSignal,
): Promise<LessonVideoItem> {
  const session = getStoredSession();
  if (!session?.tokens?.access) {
    return Promise.reject(new Error("Please log in to continue."));
  }
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const onAbort = () => {
      xhr.abort();
      reject(new Error("Upload cancelled."));
    };
    if (signal) {
      if (signal.aborted) return onAbort();
      signal.addEventListener("abort", onAbort, { once: true });
    }
    xhr.open("POST", `${API_BASE_URL}/api/courses/admin/lessons/${lessonId}/videos/`);
    xhr.setRequestHeader("Authorization", `Bearer ${session.tokens.access}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) {
        onProgress({
          loaded: e.loaded,
          total: e.total,
          percent: Math.round((e.loaded / e.total) * 100),
        });
      }
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as LessonVideoItem);
        } else {
          reject(new Error(data?.detail || "Upload failed."));
        }
      } catch {
        reject(new Error("Upload failed."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

export function updateAdminLessonVideo(
  videoId: number,
  payload:
    | FormData
    | Partial<Pick<LessonVideoItem, "title" | "video_url" | "captions_vtt" | "is_published">>,
): Promise<LessonVideoItem> {
  return adminFetch<LessonVideoItem>(`/api/courses/admin/videos/${videoId}/`, {
    method: "PATCH",
    body: payload instanceof FormData ? payload : JSON.stringify(payload),
  });
}

export function deleteAdminLessonVideo(videoId: number): Promise<void> {
  return adminFetch<void>(`/api/courses/admin/videos/${videoId}/`, {
    method: "DELETE",
  });
}

export function generateVideoCaptions(videoId: number): Promise<LessonVideoItem> {
  return adminFetch<LessonVideoItem>(`/api/courses/admin/videos/${videoId}/generate-captions/`, {
    method: "POST",
  });
}

export function generateCaptionsPreview(payload: FormData): Promise<{ captions_vtt: string }> {
  return adminFetch<{ captions_vtt: string }>(`/api/courses/admin/generate-captions-preview/`, {
    method: "POST",
    body: payload,
  });
}

// Doubts
export type DoubtReplyItem = {
  id: number;
  thread: number;
  author: number;
  author_name: string;
  author_initials: string;
  message: string;
  link_url: string;
  audio_src: string;
  is_instructor_reply: boolean;
  created_at: string;
};

export type DoubtThreadItem = {
  id: number;
  lesson: number;
  lesson_title: string;
  course_slug?: string;
  student: number;
  student_name: string;
  student_email: string;
  student_initials: string;
  question: string;
  is_resolved: boolean;
  replies: DoubtReplyItem[];
  created_at: string;
};

export function fetchAdminDoubts(params?: {
  q?: string;
  resolved?: string;
}): Promise<DoubtThreadItem[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.resolved && params.resolved !== "all") qs.set("resolved", params.resolved);
  const query = qs.toString();
  return adminFetch<DoubtThreadItem[]>(`/api/courses/admin/doubts/${query ? `?${query}` : ""}`);
}

export function replyToDoubt(threadId: number, formData: FormData): Promise<DoubtReplyItem> {
  return adminFetch<DoubtReplyItem>(`/api/courses/doubts/${threadId}/reply/`, {
    method: "POST",
    body: formData,
  });
}

export function updateAdminDoubt(
  threadId: number,
  payload: { is_resolved: boolean },
): Promise<DoubtThreadItem> {
  return adminFetch<DoubtThreadItem>(`/api/courses/admin/doubts/${threadId}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteDoubtThread(threadId: number): Promise<void> {
  return adminFetch<void>(`/api/courses/doubts/${threadId}/`, {
    method: "DELETE",
  });
}

export function deleteDoubtReply(replyId: number): Promise<void> {
  return adminFetch<void>(`/api/courses/doubt-replies/${replyId}/`, {
    method: "DELETE",
  });
}

// Access Keys (temporary pre-Razorpay unlock)
export type AccessKeyItem = {
  id: number;
  code: string;
  course_id: string;
  course_title: string;
  is_used: boolean;
  used_by_email: string;
  used_by_name: string;
  used_at: string | null;
  disclaimer_accepted: boolean;
  disclaimer_accepted_at: string | null;
  disclaimer_version: string;
  created_at: string;
};

export function fetchAdminAccessKeys(): Promise<AccessKeyItem[]> {
  return adminFetch<AccessKeyItem[]>("/api/learning/admin/keys/");
}

export function generateAdminAccessKey(courseId: string): Promise<AccessKeyItem> {
  return adminFetch<AccessKeyItem>("/api/learning/admin/keys/", {
    method: "POST",
    body: JSON.stringify({ course_id: courseId }),
  });
}
