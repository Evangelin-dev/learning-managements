import { toast as sonnerToast } from "sonner";

export const toast = Object.assign(
  (...args: Parameters<typeof sonnerToast>) => sonnerToast(...args),
  sonnerToast,
  {
    success: (..._args: Parameters<typeof sonnerToast.success>) => undefined,
  },
);
