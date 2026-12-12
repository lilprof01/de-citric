"use client";

import { Minus, Plus, ShoppingBag } from "lucide-react";
import { MAX_QTY } from "@/lib/booking";
import { cn } from "@/lib/utils";
import { useCart } from "./cart-provider";

/** Header cart icon with a count badge. Opens the cart drawer. */
export function CartButton({ className }: { className?: string }) {
  const { count, setOpen } = useCart();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={count ? `Open cart, ${count} item${count === 1 ? "" : "s"}` : "Open cart"}
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full border border-current/20 transition-colors hover:border-accent hover:text-accent-ink",
        className,
      )}
    >
      <ShoppingBag className="size-5" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-on-accent tabular-nums">
          {count}
        </span>
      )}
    </button>
  );
}

/** − qty + stepper for one product. Going below 1 removes it. */
export function QtyStepper({ id, name, size = "md" }: { id: string; name: string; size?: "sm" | "md" }) {
  const { qtyOf, setQty } = useCart();
  const qty = qtyOf(id);
  const btn = cn(
    "grid shrink-0 place-items-center rounded-full border border-ink/20 transition-colors hover:border-accent hover:text-accent-ink disabled:opacity-40",
    size === "sm" ? "size-8" : "size-9",
  );
  return (
    <div className="flex items-center gap-2" role="group" aria-label={`Quantity of ${name}`}>
      <button type="button" onClick={() => setQty(id, qty - 1)} aria-label={`One less ${name}`} className={btn}>
        <Minus className="size-3.5" />
      </button>
      <span className="w-6 text-center text-[15px] font-medium tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        onClick={() => setQty(id, qty + 1)}
        disabled={qty >= MAX_QTY}
        aria-label={`One more ${name}`}
        className={btn}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

/** Add button that turns into a qty stepper once the product is in the cart. */
export function AddToCart({ id, name }: { id: string; name: string }) {
  const { qtyOf, add } = useCart();
  if (qtyOf(id) > 0) return <QtyStepper id={id} name={name} />;
  return (
    <button
      type="button"
      onClick={() => add(id)}
      aria-label={`Add ${name} to cart`}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-ink/20 px-4 text-[11px] font-semibold tracking-[0.18em] transition-colors duration-300 hover:border-accent hover:bg-accent hover:text-on-accent"
    >
      <Plus className="size-3.5" /> ADD
    </button>
  );
}

/** Shows a category's tab in the product list and scrolls there. Usable from server components. */
export function ShopCategoryButton({
  categoryId,
  ...props
}: Omit<React.ComponentProps<"button">, "type" | "onClick"> & { categoryId: string }) {
  const { showCategory } = useCart();
  return <button type="button" onClick={() => showCategory(categoryId)} {...props} />;
}
