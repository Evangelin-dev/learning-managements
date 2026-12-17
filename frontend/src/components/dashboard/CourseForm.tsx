
import { Link, useNavigate } from "@tanstack/react-router";
import {
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "@/lib/toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import { Panel } from "./common";
import { type Course, type Section, categories, instructors } from "@/lib/data";
import { API_BASE_URL, getStoredSession } from "@/lib/auth";
import { uploadAdminCourseThumbnail } from "@/lib/admin";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function apiRequest(path: string, options: RequestInit = {}) {
  const session = getStoredSession();
  const token = session?.tokens?.access;

  if (!token) {
    throw new Error("Your login session has expired. Please log in again.");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data.detail ||
      data.slug?.[0] ||
      data.title?.[0] ||
      data.non_field_errors?.[0] ||
      `Request failed (${response.status})`;

    throw new Error(message);
  }

  return data;
}

export function CourseForm({ course }: { course?: Course }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState(course?.title ?? "");
  const [subtitle, setSubtitle] = useState(course?.subtitle ?? "");
  const [description, setDescription] = useState(course?.description ?? "");
  const [category, setCategory] = useState(course?.categoryId ?? "");
  const [instructor, setInstructor] = useState(course?.instructorId ?? "priya");

  const [pricing, setPricing] = useState<"paid" | "free">(
    course?.isFree ? "free" : "paid"
  );

  const [price, setPrice] = useState(String(course?.price ?? ""));
  const [discount, setDiscount] = useState(
    String(course?.discountPrice ?? "")
  );

  const [access, setAccess] = useState(
    course?.accessDuration ?? "Lifetime"
  );

  const [visible, setVisible] = useState(
    course ? course.status === "published" : false
  );

  const [preview, setPreview] = useState(course?.previewEnabled ?? true);

  const [thumb, setThumb] = useState<string | undefined>(course?.image);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const [outcomes, setOutcomes] = useState<string[]>(
    course?.outcomes ?? [""]
  );

  const [sections, setSections] = useState<Section[]>(
    course?.sections ?? [
      { id: "s1", title: "Introduction", lessons: [] },
    ]
  );

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleThumbnailChange = (file?: File) => {
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Only JPG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Thumbnail size must not exceed 5 MB.");
      return;
    }

    setThumbnailFile(file);
    setThumb(URL.createObjectURL(file));
  };

  const save = async (publish?: boolean) => {
    const err: Record<string, string> = {};

    if (title.trim().length < 4) {
      err.title = "Title must be at least 4 characters";
    }

    if (!category) {
      err.category = "Choose a category";
    }

    if (pricing === "paid" && !(Number(price) > 0)) {
      err.price = "Enter a valid price";
    }

    if (
      pricing === "paid" &&
      discount &&
      Number(discount) >= Number(price)
    ) {
      err.discount = "Discount price must be lower than the price";
    }

    setErrors(err);

    if (Object.keys(err).length) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    const slug = createSlug(title);

    if (!slug) {
      toast.error("Please enter a valid course title.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        slug,
        title: title.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        price: pricing === "free" ? 0 : Number(price),
        discount_price:
          pricing === "free" ? 0 : Number(discount || price),
        status: (publish ?? visible) ? "published" : "draft",
      };

      let savedCourse: { id: number };

      if (course) {
        const courseId = Number(course.id);

        if (!Number.isInteger(courseId) || courseId <= 0) {
          throw new Error(
            "This course has a frontend demo ID, not a Django database ID. Please create it through Add Course first."
          );
        }

        savedCourse = await apiRequest(
          `/api/courses/admin/courses/${courseId}/`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
      } else {
        savedCourse = await apiRequest(
          "/api/courses/admin/courses/",
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        );
      }

      const courseId = savedCourse.id;

      if (!courseId) {
        throw new Error("Course was saved, but the API did not return its ID.");
      }

      // Upload thumbnail only after the course exists in Django.
      if (thumbnailFile) {
        await uploadAdminCourseThumbnail(courseId, thumbnailFile);
      }

      // Save lesson titles for newly created courses.
      // The current Django Lesson model does not store duration or preview.
      if (!course) {
        for (const section of sections) {
          for (const lesson of section.lessons) {
            if (!lesson.title.trim()) continue;

            await apiRequest(
              `/api/courses/admin/courses/${courseId}/lessons/`,
              {
                method: "POST",
                body: JSON.stringify({
                  title: lesson.title.trim(),
                  is_published: true,
                }),
              }
            );
          }
        }
      }

      toast.success(
        course
          ? "Course updated successfully."
          : publish
            ? "Course published successfully."
            : "Course saved as draft."
      );

      navigate({ to: "/admin/courses" });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the course.";

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const updateSection = (i: number, patch: Partial<Section>) => {
    setSections((current) =>
      current.map((section, index) =>
        index === i ? { ...section, ...patch } : section
      )
    );
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <Panel title="Basic information">
          <div className="space-y-4">
            <F label="Course title" error={errors.title}>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. ETF Investing"
              />
            </F>

            <F label="Short description">
              <Input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="One line shown on course cards"
              />
            </F>

            <F label="Full description">
              <Textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </F>

            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Category" error={errors.category}>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </F>

              <F label="Instructor">
                <Select value={instructor} onValueChange={setInstructor}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {instructors.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </F>
            </div>
          </div>
        </Panel>

        <Panel title="Learning outcomes">
          <div className="space-y-2">
            {outcomes.map((outcome, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={outcome}
                  onChange={(e) =>
                    setOutcomes((current) =>
                      current.map((item, i) =>
                        i === index ? e.target.value : item
                      )
                    )
                  }
                  placeholder="What will students be able to do?"
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setOutcomes((current) =>
                      current.filter((_, i) => i !== index)
                    )
                  }
                  aria-label="Remove outcome"
                >
                  <X />
                </Button>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOutcomes((current) => [...current, ""])}
            >
              <Plus />
              Add outcome
            </Button>
          </div>
        </Panel>

        <Panel
          title="Syllabus"
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setSections((current) => [
                  ...current,
                  {
                    id: `s${Date.now()}`,
                    title: "New section",
                    lessons: [],
                  },
                ])
              }
            >
              <Plus />
              Section
            </Button>
          }
        >
          <div className="space-y-4">
            {sections.map((section, index) => (
              <div
                key={section.id}
                className="rounded-lg border border-border bg-background p-4"
              >
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />

                  <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                    Section {index + 1}
                  </span>

                  <Input
                    value={section.title}
                    onChange={(e) =>
                      updateSection(index, { title: e.target.value })
                    }
                    className="h-8 bg-surface"
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setSections((current) =>
                        current.filter((_, i) => i !== index)
                      )
                    }
                    aria-label="Delete section"
                  >
                    <Trash2 />
                  </Button>
                </div>

                <ul className="mt-3 space-y-1.5 pl-6">
                  {section.lessons.map((lesson, lessonIndex) => (
                    <li
                      key={lesson.id}
                      className="flex items-center gap-2 rounded-md bg-surface px-3 py-2 text-sm"
                    >
                      <span className="w-5 text-xs text-muted-foreground">
                        {lessonIndex + 1}.
                      </span>

                      <span className="min-w-0 flex-1 truncate">
                        {lesson.title}
                      </span>

                      <span className="text-xs text-muted-foreground">
                        {lesson.duration}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateSection(index, {
                            lessons: section.lessons.filter(
                              (item) => item.id !== lesson.id
                            ),
                          })
                        }
                        aria-label="Remove lesson"
                      >
                        <X className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    </li>
                  ))}

                  <li>
                    <button
                      type="button"
                      className="text-xs font-semibold text-primary hover:underline"
                      onClick={() =>
                        updateSection(index, {
                          lessons: [
                            ...section.lessons,
                            {
                              id: `l${Date.now()}`,
                              title: `New lesson ${section.lessons.length + 1}`,
                              duration: "0:00",
                              seconds: 0,
                            },
                          ],
                        })
                      }
                    >
                      + Add lesson
                    </button>
                  </li>
                </ul>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Course thumbnail">
          <div className="space-y-3">
            <label className="block cursor-pointer overflow-hidden rounded-lg border-2 border-dashed border-border bg-background transition-colors hover:border-primary">
              {thumb ? (
                <img
                  src={thumb}
                  alt="Course thumbnail preview"
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="flex aspect-video flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  <ImagePlus className="h-8 w-8" />
                  <span>Click to upload thumbnail</span>
                  <span className="text-xs">1280 × 720 recommended</span>
                </div>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={saving}
                onChange={(e) => {
                  handleThumbnailChange(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>

            <p className="text-xs text-muted-foreground">
              JPG, PNG or WEBP. Maximum size 5 MB.
            </p>

            {thumbnailFile && (
              <div className="flex items-center justify-between gap-2 rounded-md bg-muted p-2 text-xs">
                <span className="min-w-0 truncate">
                  {thumbnailFile.name}
                </span>
                <span className="shrink-0">
                  {(thumbnailFile.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>
            )}

            {thumbnailFile && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setThumbnailFile(null);
                  setThumb(course?.image);
                }}
              >
                Remove selected image
              </Button>
            )}
          </div>
        </Panel>

        <Panel title="Pricing">
          <RadioGroup
            value={pricing}
            onValueChange={(value) =>
              setPricing(value as "paid" | "free")
            }
            className="grid grid-cols-2 gap-2"
          >
            {(["paid", "free"] as const).map((item) => (
              <Label
                key={item}
                htmlFor={`p-${item}`}
                className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 capitalize ${
                  pricing === item
                    ? "border-primary bg-accent"
                    : "border-border"
                }`}
              >
                <RadioGroupItem value={item} id={`p-${item}`} />
                {item}
              </Label>
            ))}
          </RadioGroup>

          {pricing === "paid" && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <F label="Price (₹)" error={errors.price}>
                <Input
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </F>

              <F label="Discount price (₹)" error={errors.discount}>
                <Input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </F>
            </div>
          )}

          <div className="mt-4">
            <F label="Access duration">
              <Select value={access} onValueChange={setAccess}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Lifetime", "1 year", "6 months", "3 months"].map(
                    (item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </F>
          </div>
        </Panel>

        <Panel title="Visibility">
          <div className="space-y-4">
            <Toggle
              label="Visible on website"
              desc="Show this course in the public catalogue"
              checked={visible}
              onChange={setVisible}
            />

            <Toggle
              label="Free preview"
              desc="Let visitors watch the first lesson"
              checked={preview}
              onChange={setPreview}
            />
          </div>
        </Panel>

        <div className="flex flex-col gap-2">
          <Button
            onClick={() => save(true)}
            disabled={saving}
          >
            {saving && <Loader2 className="animate-spin" />}
            {course ? "Save changes" : "Publish course"}
          </Button>

          {!course && (
            <Button
              variant="outline"
              onClick={() => save(false)}
              disabled={saving}
            >
              Save as draft
            </Button>
          )}

          <Button asChild variant="ghost" disabled={saving}>
            <Link to="/admin/courses">Cancel</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function F({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
      {error && (
        <p className="mt-1 text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

function Toggle({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
