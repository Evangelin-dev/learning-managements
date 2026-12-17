
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, ShoppingCart } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useCart, type CartItem } from "@/lib/cart";

type Props = {
  item: Omit<CartItem, "quantity">;
  buttonLabel?: string;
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
  buttonLabel,
  className,
  size = "default",
  variant = "outline",
  disabled,
}: Props) {
  const { has, add } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [signupPromptOpen, setSignupPromptOpen] = useState(false);

  const inCart = has(item.id);

  const handleAdd = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (adding) return;

    try {
      setAdding(true);
      await add(item);
    } catch (error) {
      if (
        error instanceof Error &&
        /please log in|session expired/i.test(error.message)
      ) {
        setSignupPromptOpen(true);
        return;
      }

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
    <>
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
        {adding ? "Adding..." : buttonLabel ?? "Add to Cart"}
      </Button>

      <Dialog open={signupPromptOpen} onOpenChange={setSignupPromptOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign up before adding to cart</DialogTitle>
            <DialogDescription>
              Please create an account or log in first, then you can add this
              course to your cart.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button asChild variant="outline">
              <a href="/login?tab=login">Log in</a>
            </Button>
            <Button asChild>
              <a href="/login?tab=signup">Sign up</a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
