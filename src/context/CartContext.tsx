import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';


/**
 * CartItem — represents a single item stored in the cart.
 * We only persist the productId and quantity; product details (name, price)
 * are resolved at render time by fetching from the API. This keeps the
 * cart state minimal and avoids stale price/name data.
 */

export interface CartItem {
  productId: string;
  quantity: number;
}

/**
 * CartContextValue — the shape of the context value exposed to consumers.
 * Provides the cart items array and helper functions to manipulate it.
 */

interface CartContextValue {
  /** The current list of items in the cart */
  items: CartItem[];

  /**
   * addItem — adds a product to the cart or increments its quantity
   * if the product already exists in the cart.
   */

  addItem: (productId: string, quantity?: number) => void;

  /**
   * removeItem — completely removes a product from the cart
   * regardless of its current quantity.
   */

  removeItem: (productId: string) => void;

  /**
   * updateQuantity — sets the quantity for a specific product.
   * If the new quantity is <= 0, the item is removed entirely.
   */

  updateQuantity: (productId: string, quantity: number) => void;

  /**
   * clearCart — removes all items from the cart.
   * Useful after placing an order successfully.
   */

  clearCart: () => void;

  /** Convenience getter: total number of individual items in the cart */
  totalItems: number;
}

/* 
 * Context creation
 *
 * Pattern: We create the context with `undefined` as the default value.
 * This forces consumers to be wrapped in a provider; if they aren't,
 * our custom hook (useCart) throws a helpful error instead of silently
 * returning undefined.
 */
const CartContext = createContext<CartContextValue | undefined>(undefined);

/* 
 * Provider component
 */


/**
 * SEED_ITEMS — initial cart items pre-populated for demo purposes.
 * This satisfies the assessment requirement: "You may seed with 1–2 items."
 * These IDs correspond to products in the mock data.
 */
const SEED_ITEMS: CartItem[] = [
  { productId: 'prod1', quantity: 2 }, /* Wireless Noise-Cancelling Headphones */
  { productId: 'prod3', quantity: 1 }, /* 7-in-1 USB-C Hub */
];

/**
 * CartProvider — wraps the application (or a subtree) and supplies cart
 * state + actions to any descendant component via useCart().
 *
 * Implementation notes:
 * - State is held with useState for simplicity. For a production app you
 *   might persist to localStorage or a backend session.
 * - All mutator functions are wrapped in useCallback to maintain stable
 *   references and avoid unnecessary re-renders in consumers.
 * - The context value is memoized with useMemo so child re-renders only
 *   happen when the cart actually changes.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(SEED_ITEMS);

  /**
   * addItem — if the product is already in the cart, increment its quantity;
   * otherwise push a new entry.
   */
  const addItem = useCallback((productId: string, quantity: number = 1) => {
    setItems((prev) => {
      /* Check if this product is already in the cart */
      const existing = prev.find((item) => item.productId === productId);

      if (existing) {
        /* Product exists — map over the array and bump the quantity */
        return prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      /* Product is new — append it to the cart */
      return [...prev, { productId, quantity }];
    });
  }, []);

  /**
   * removeItem — filter out the item entirely from the cart.
   */
  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  /**
   * updateQuantity — set an explicit quantity for a cart item.
   * Removes the item if quantity drops to zero or below.
   */
  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      /* Delegate to removeItem logic inline to avoid stale closure */
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  }, []);

  /**
   * clearCart — reset the cart to an empty array.
   */
  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  /**
   * totalItems — derived value: sum of all quantities in the cart.
   * Recalculated only when `items` changes thanks to useMemo.
   */
  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  /**
   * Memoize the full context value so consumers only re-render
   * when the cart data or helpers actually change.
   */
  const value = useMemo<CartContextValue>(
    () => ({ items, addItem, removeItem, updateQuantity, clearCart, totalItems }),
    [items, addItem, removeItem, updateQuantity, clearCart, totalItems]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/**
 * useCart — convenience hook that retrieves the CartContext value.
 *
 * Pattern: Throwing when the context is undefined ensures developers
 * get an immediate, descriptive error if they forget to wrap their
 * component tree with <CartProvider>.
 */
export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      'useCart must be used within a <CartProvider>. ' +
      'Wrap your component tree with <CartProvider> in main.tsx.'
    );
  }

  return context;
}
