
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCart, type CartItem } from "@/lib/cart";

type Props = {
  item: Omit<CartItem, "quantity">;
  className?: string;
  size?: "sm" | "default" | "lg";
  variant?: "solid" | "outline";
  disabled?: boolean;
};

const solid = "bg-[#0056B3] text-white hover:bg-[#004494] active:bg-[#003A7D]";
const outline =
  "border-2 border-[#0056B3] bg-transparent text-[#0056B3] hover:bg-[#0056B3] hover:text-white";
const added =
  "border-2 border-[#2EC4CC] bg-[#D6F5F6] text-[#007C89] hover:bg-[#c3eff1] hover:text-[#007C89]";

export function AddToCartButton({
  item,
  className,
  size = "default",
  variant = "outline",
  disabled,
}: Props) {
  const { has, add } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const inCart = has(item.id);

  const handleAdd = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (adding) return;

    try {
      setAdding(true);
      const added = await add(item);

      if (added) {
        toast.success(`"${item.title}" added to cart`);
      } else {
        toast.info("This course is already in your cart.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to add course to cart.",
      );
    } finally {
      setAdding(false);
    }
  };

  if (inCart) {
    return (
      <Button
        type="button"
        size={size}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          navigate({ to: "/cart" });
        }}
        className={cn("rounded-full font-semibold", added, className)}
      >
        <Check className="mr-2 h-4 w-4" />
        Go to Cart
      </Button>
    );
  }

  return (
    <Button
      type="button"
      size={size}
      disabled={disabled || adding}
      onClick={handleAdd}
      className={cn(
        "rounded-full font-semibold",
        variant === "solid" ? solid : outline,
        className,
      )}
    >
      <ShoppingCart className="mr-2 h-4 w-4" />
      {adding ? "Adding..." : "Add to Cart"}
    </Button>
  );
}
