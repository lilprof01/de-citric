"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PriceItem, SiteContent } from "@/content/site";
import {
  clampQty,
  linesFromCart,
  MAX_LINES,
  orderableItems,
  type CartLine,
  type OrderConfig,
  type OrderLine,
} from "@/lib/booking";
import { CartBar } from "./cart-bar";
import { CartDrawer } from "./cart-drawer";

/** Shop settings and products the cart needs, read on the server (src/server/content). */
export type CartContent = Pick<SiteContent, "payment" | "priceList" | "openingHours"> & {
  whatsapp: string;
  shopName: string;
};

type CartContextValue = {
  /** Products that can be added, in display order. */
  items: PriceItem[];
  config: OrderConfig;
  /** Weekly pickup hours. */
  pickupHours: SiteContent["openingHours"];
  /** Cart lines resolved against the current products (removed products drop out). */
  lines: OrderLine[];
  /** Total number of units in the cart. */
  count: number;
  qtyOf: (id: string) => number;
  add: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Category tab the product list shows; set by the category cards. */
  shownCategory: string | null;
  showCategory: (categoryId: string) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

const STORAGE_KEY = "dc-cart-v1";

function readStored(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((l): l is CartLine => typeof l?.id === "string" && typeof l?.qty === "number")
      .slice(0, MAX_LINES)
      .map((l) => ({ id: l.id, qty: clampQty(l.qty) }));
  } catch {
    return [];
  }
}

export function CartProvider({ content, children }: { content: CartContent; children: React.ReactNode }) {
  const { payment, priceList, whatsapp, shopName, openingHours } = content;
  const items = useMemo(() => orderableItems(priceList), [priceList]);
  const config = useMemo<OrderConfig>(() => ({ shopName, payment, whatsapp }), [shopName, payment, whatsapp]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [shownCategory, setShownCategory] = useState<string | null>(null);

  // Read the saved cart after hydration, so the server HTML and first render match.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage
    setCart(readStored());
    setLoaded(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setCart(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* storage full or blocked: the cart still works for this visit */
    }
  }, [cart, loaded]);

  const lines = useMemo(() => linesFromCart(items, cart), [items, cart]);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);

  const setQty = useCallback((id: string, qty: number) => {
    setCart((c) => (qty < 1 ? c.filter((l) => l.id !== id) : c.map((l) => (l.id === id ? { ...l, qty: clampQty(qty) } : l))));
  }, []);
  const add = useCallback((id: string) => {
    setCart((c) => {
      const line = c.find((l) => l.id === id);
      if (line) return c.map((l) => (l.id === id ? { ...l, qty: clampQty(l.qty + 1) } : l));
      return c.length >= MAX_LINES ? c : [...c, { id, qty: 1 }];
    });
  }, []);
  const remove = useCallback((id: string) => setCart((c) => c.filter((l) => l.id !== id)), []);
  const clear = useCallback(() => setCart([]), []);
  const showCategory = useCallback((categoryId: string) => {
    setShownCategory(categoryId);
    document.getElementById("prices")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      config,
      pickupHours: openingHours,
      lines,
      count,
      qtyOf: (id) => lines.find((l) => l.item.id === id)?.qty ?? 0,
      add,
      setQty,
      remove,
      clear,
      open,
      setOpen,
      shownCategory,
      showCategory,
    }),
    [items, config, openingHours, lines, count, add, setQty, remove, clear, open, shownCategory, showCategory],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <CartBar />
      <CartDrawer />
    </CartContext.Provider>
  );
}
