import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import * as api from '../api';
import type { Cart } from '../types';

const CART_KEY = 'cartId';

interface CartContextValue {
  cart: Cart | null;
  count: number;
  total: number;
  error: string | null;
  add: (productId: string, quantity?: number) => Promise<void>;
  update: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The cart lives in MongoDB; the browser only remembers its id
  useEffect(() => {
    const id = localStorage.getItem(CART_KEY);
    if (!id) return;
    api
      .getCart(id)
      .then(setCart)
      .catch(() => localStorage.removeItem(CART_KEY)); // expired, or deleted after a payment
  }, []);

  // Shared so that two quick clicks before the cart exists don't create two carts
  const creating = useRef<Promise<string> | null>(null);

  const cartId = () => {
    const stored = localStorage.getItem(CART_KEY);
    if (stored) return Promise.resolve(stored);
    creating.current ??= api.createCart().then(
      (c) => {
        localStorage.setItem(CART_KEY, c._id);
        return c._id;
      },
      (err) => {
        creating.current = null;
        throw err;
      },
    );
    return creating.current;
  };

  const run = async (action: (cartId: string) => Promise<Cart>) => {
    setError(null);
    try {
      setCart(await action(await cartId()));
    } catch (err) {
      setError(api.errorMessage(err));
    }
  };

  const clear = useCallback(() => {
    localStorage.removeItem(CART_KEY);
    creating.current = null;
    setCart(null);
  }, []);

  const items = cart?.items ?? [];
  const value: CartContextValue = {
    cart,
    error,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
    add: (productId, quantity = 1) => run((id) => api.addToCart(id, productId, quantity)),
    update: (productId, quantity) => run((id) => api.updateCartItem(id, productId, quantity)),
    remove: (productId) => run((id) => api.removeCartItem(id, productId)),
    clear,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
