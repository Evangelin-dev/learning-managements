
import { useEffect, useState } from "react";
import {
  addCourseToCart,
  fetchCart,
  removeCartItem,
  clearCart as clearCartApi,
  type CartResponse,
} from "@/lib/learning";
import { API_BASE_URL } from "@/lib/auth";

export const CART_KEY = "learning-cart";
export const CART_EVENT = "cart-updated";

export type CartItem = {
  id: string; // Course slug
  dbId?: number; // Django Course ID
  cartItemId?: number; // Django CartItem ID
  title: string;
  subtitle?: string;
  price: number;
  originalPrice?: number;
  image?: string;
  lessons?: number;
  quantity: number;
};

type ApiCourseLite = {
  id: number;
  slug: string;
  title: string;
  subtitle?: string;
  status?: string;
  price: number | string;
  discount_price?: number | string | null;
  lessons?: unknown[];
};

type ApiCartItem = CartResponse["items"][number];

const toNumber = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

// Extra course details which are not included in the Django cart serializer.
const courseDetails = new Map<string, Partial<CartItem>>();

let cartItems: CartItem[] = [];
let initialized = false;
let loadingPromise: Promise<CartItem[]> | null = null;

const listeners = new Set<(items: CartItem[]) => void>();

function notify() {
  listeners.forEach((listener) => listener([...cartItems]));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CART_EVENT));
  }
}

function rememberCourse(item: Partial<CartItem> & { id: string }) {
  courseDetails.set(item.id, {
    ...courseDetails.get(item.id),
    ...item,
  });
}

function mapApiItem(item: ApiCartItem): CartItem {
  const details = courseDetails.get(item.slug) ?? {};
  const originalPrice = toNumber(item.original_price);
  const finalPrice = toNumber(item.final_price);

  return {
    ...details,
    id: item.slug,
    dbId: item.course_id,
    cartItemId: item.id,
    title: item.title,
    price: finalPrice,
    originalPrice:
      originalPrice > finalPrice ? originalPrice : undefined,
    quantity: 1,
  };
}

function applyApiCart(cart: CartResponse): CartItem[] {
  cartItems = cart.items.map(mapApiItem);
  initialized = true;
  notify();
  return [...cartItems];
}

export async function refreshCart(): Promise<CartItem[]> {
  if (loadingPromise) return loadingPromise;

  loadingPromise = fetchCart()
    .then(applyApiCart)
    .catch((error) => {
      // Do not show a login error just because the header loaded.
      cartItems = [];
      initialized = true;
      notify();
      throw error;
    })
    .finally(() => {
      loadingPromise = null;
    });

  return loadingPromise;
}

export function readCart(): CartItem[] {
  return [...cartItems];
}

export function isInCart(id: string) {
  return cartItems.some((item) => item.id === id);
}

async function resolveCourseDbId(item: Omit<CartItem, "quantity">): Promise<number> {
  if (item.dbId != null) return item.dbId;

  const response = await fetch(
    `${API_BASE_URL}/api/courses/${encodeURIComponent(item.id)}/`,
  );
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      data &&
      typeof data === "object" &&
      "detail" in data &&
      typeof data.detail === "string"
        ? data.detail
        : "Unable to load course details.";
    throw new Error(detail);
  }

  if (
    !data ||
    typeof data !== "object" ||
    !("id" in data) ||
    typeof data.id !== "number" ||
    !Number.isInteger(data.id)
  ) {
    throw new Error("Course details are invalid. Please try again.");
  }

  return data.id;
}

export async function addToCart(
  item: Omit<CartItem, "quantity">,
): Promise<boolean> {
  if (isInCart(item.id)) return false;

  const dbId = await resolveCourseDbId(item);
  rememberCourse({ ...item, dbId });

  const response = await addCourseToCart(dbId);
  applyApiCart(response.cart);

  return !response.already_exists;
}

export async function removeFromCart(id: string): Promise<void> {
  const item = cartItems.find((cartItem) => cartItem.id === id);
  if (!item?.cartItemId) return;

  const response = await removeCartItem(item.cartItemId);
  applyApiCart(response.cart);
}

export async function removeManyFromCart(ids: string[]): Promise<void> {
  const itemsToRemove = cartItems.filter(
    (item) => ids.includes(item.id) && item.cartItemId,
  );

  await Promise.all(
    itemsToRemove.map((item) => removeCartItem(item.cartItemId!)),
  );

  await refreshCart();
}

export async function clearCart(): Promise<void> {
  const response = await clearCartApi();
  applyApiCart(response.cart);
}

/** Convert a Django course into the format used by course cards. */
export function cartItemFromApi(
  course: ApiCourseLite,
  image?: string,
): Omit<CartItem, "quantity"> {
  const price = toNumber(course.price);
  const discount = toNumber(course.discount_price);
  const finalPrice =
    discount > 0 && discount < price ? discount : price;

  const item: Omit<CartItem, "quantity"> = {
    id: course.slug,
    dbId: course.id,
    title: course.title,
    subtitle: course.subtitle,
    price: finalPrice,
    originalPrice: finalPrice < price ? price : undefined,
    image,
    lessons: Array.isArray(course.lessons)
      ? course.lessons.length
      : undefined,
  };

  rememberCourse(item);
  return item;
}

/**
 * Refresh the cart from Django.
 * The courses argument is used only to preserve extra course details.
 */
export async function syncCartWithCourses(
  courses?: ApiCourseLite[],
): Promise<CartItem[]> {
  if (courses) {
    courses.forEach((course) => {
      if (!course.status || course.status.toLowerCase() === "published") {
        cartItemFromApi(course);
      }
    });
  }

  return refreshCart();
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>(readCart());

  useEffect(() => {
    const update = (nextItems: CartItem[]) => setItems(nextItems);

    listeners.add(update);

    // Refresh from the database when the cart is first used.
    if (!initialized) {
      refreshCart().catch(() => {
        // Authentication errors are handled when the user tries to add/remove.
      });
    }

    // PaymentModal also updates the cart through this event.
    const handleExternalUpdate = () => {
      refreshCart().catch(() => {});
    };

    window.addEventListener(CART_EVENT, handleExternalUpdate);

    return () => {
      listeners.delete(update);
      window.removeEventListener(CART_EVENT, handleExternalUpdate);
    };
  }, []);

  const has = (id: string) => items.some((item) => item.id === id);

  const total = items.reduce((sum, item) => sum + item.price, 0);
  const originalTotal = items.reduce(
    (sum, item) => sum + (item.originalPrice ?? item.price),
    0,
  );

  return {
    items,
    count: items.length,
    total,
    originalTotal,
    savings: originalTotal - total,
    has,
    add: addToCart,
    remove: removeFromCart,
    clear: clearCart,
  };
}
