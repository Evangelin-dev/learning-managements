import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Lock, PlayCircle, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PaymentModal } from "@/components/site/PaymentModal";
import { COURSE, formatPrice } from "@/lib/data";
import { removeManyFromCart, syncCartWithCourses, useCart } from "@/lib/cart";

export const Route = createFileRoute("/_site/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — Vilaiyosai" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, count, total, originalTotal, savings, remove } = useCart();
  const [syncing, setSyncing] = useState(true);
  const [paymentOpen, setPaymentOpen] = useState(false);

  // Drop deleted / unpublished courses whenever the cart is opened or the tab regains focus
  useEffect(() => {
    let active = true;
    const sync = () => {
      const before = items.length;
      syncCartWithCourses().then((next) => {
        if (!active) return;
        setSyncing(false);
        if (before > 0 && next.length < before) {
          toast.info("Some courses are no longer available and were removed from your cart.");
        }
      });
    };
    sync();
    window.addEventListener("focus", sync);
    return () => {
      active = false;
      window.removeEventListener("focus", sync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (count === 0) {
    return (
      <main className="min-h-[70vh] bg-[#F8FBFD] px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#D6F5F6]">
            <ShoppingCart className="h-9 w-9 text-[#0056B3]" />
          </div>
          <h1 className="mb-3 text-3xl font-bold text-[#001C3C]">Your cart is empty</h1>
          <p className="mb-8 text-[#64748B]">
            {syncing ? "Checking your cart..." : "Explore our courses and start learning!"}
          </p>
          <Button asChild className="rounded-full bg-[#0056B3] px-7 text-white hover:bg-[#004494]">
            <Link to="/courses">
              Explore Courses
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  const single = count === 1 ? items[0] : undefined;

  return (
    <main className="min-h-[70vh] bg-[#F8FBFD] py-10 sm:py-14">
      <div className="container-page">
        <h1 className="font-display text-3xl font-bold text-[#001C3C]">Shopping Cart</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {count} course{count === 1 ? "" : "s"} in cart
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* ITEMS */}
          <ul className="space-y-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E1E8ED] bg-white p-4 shadow-[0_3px_16px_rgba(0,28,60,0.05)] sm:flex-row"
              >
                <Link
                  to={item.id === "ai-agentic" ? "/courses/ai-agentic" : "/courses/$courseId"}
                  params={{ courseId: item.id }}
                  className="block shrink-0 overflow-hidden rounded-xl sm:w-48"
                >
                  <img
                    src={item.image || COURSE.image}
                    alt={item.title}
                    className="aspect-video h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <h2 className="line-clamp-2 font-semibold text-[#001C3C]">{item.title}</h2>
                  {item.subtitle && (
                    <p className="mt-1 line-clamp-2 text-sm text-[#64748B]">{item.subtitle}</p>
                  )}
                  {item.lessons !== undefined && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-[#4A5B6E]">
                      <PlayCircle className="h-3.5 w-3.5 text-[#007C89]" />
                      {item.lessons} lessons · Lifetime access
                    </p>
                  )}

                  <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                    <button
                      onClick={() => {
                        remove(item.id);
                        toast.success("Removed from cart");
                      }}
                      className="flex items-center gap-1.5 text-sm font-medium text-[#DC2626] hover:underline"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                    <div className="text-right">
                      <div className="text-lg font-bold text-[#0056B3]">{formatPrice(item.price)}</div>
                      {item.originalPrice && (
                        <div className="text-xs text-[#64748B] line-through">
                          {formatPrice(item.originalPrice)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* SUMMARY */}
          <aside>
            <div className="sticky top-24 rounded-2xl border border-[#E1E8ED] bg-white p-6 shadow-[0_8px_30px_rgba(0,28,60,0.08)]">
              <h2 className="font-display text-lg font-semibold text-[#001C3C]">Order summary</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-[#4A5B6E]">
                  <dt>Original price</dt>
                  <dd>{formatPrice(originalTotal)}</dd>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <dt>Discount</dt>
                    <dd>−{formatPrice(savings)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E5EDF3] pt-3 text-base font-bold text-[#001C3C]">
                  <dt>Total</dt>
                  <dd>{formatPrice(total)}</dd>
                </div>
              </dl>

              <Button
                size="lg"
                onClick={() => setPaymentOpen(true)}
                className="mt-6 h-12 w-full rounded-full bg-[#0056B3] font-semibold text-white hover:bg-[#004494]"
              >
                <Lock className="mr-2 h-4 w-4" />
                Proceed to Checkout
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="mt-3 h-12 w-full rounded-full border-2 border-[#0056B3] font-semibold text-[#0056B3] hover:bg-[#0056B3] hover:text-white"
              >
                <Link to="/courses">Continue Shopping</Link>
              </Button>

              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#64748B]">
                <ShieldCheck className="h-4 w-4 text-[#007C89]" />
                7-day money-back guarantee
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* TODO (Django): for multiple courses, create one order with all dbIds,
          e.g. POST /api/orders/ { course_ids: items.map(i => i.dbId) } */}
      <PaymentModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        amount={total}
        courseName={single ? single.title : `${count} courses`}
        courseId={single?.dbId}
        onSuccess={() => {
          removeManyFromCart(items.map((i) => i.id));
          setPaymentOpen(false);
        }}
      />
    </main>
  );
}
