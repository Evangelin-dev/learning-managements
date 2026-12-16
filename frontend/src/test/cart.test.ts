import { afterEach, describe, expect, it, vi } from "vitest";
import { addCourseToCart } from "@/lib/learning";
import { addToCart, readCart } from "@/lib/cart";

vi.mock("@/lib/learning", () => ({
  addCourseToCart: vi.fn(),
  fetchCart: vi.fn(),
  removeCartItem: vi.fn(),
  clearCart: vi.fn(),
}));

describe("addToCart", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("resolves the course database ID from its slug when it is missing", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 42 }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.mocked(addCourseToCart).mockResolvedValue({
      message: "Course added to cart.",
      already_exists: false,
      cart: {
        id: 1,
        items: [
          {
            id: 7,
            course_id: 42,
            title: "Test course",
            slug: "test-course",
            original_price: 100,
            final_price: 80,
            discount_amount: 20,
            added_at: "2026-12-16T00:00:00Z",
          },
        ],
        total_items: 1,
        total_original_price: 100,
        total_discount: 20,
        total_payable: 80,
        created_at: "2026-12-16T00:00:00Z",
        updated_at: "2026-12-16T00:00:00Z",
      },
    });

    await expect(
      addToCart({
        id: "test-course",
        title: "Test course",
        price: 80,
      }),
    ).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/courses\/test-course\/$/),
    );
    expect(addCourseToCart).toHaveBeenCalledWith(42);
    expect(readCart()[0].dbId).toBe(42);
  });
});
