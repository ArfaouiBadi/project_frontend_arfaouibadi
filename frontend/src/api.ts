import axios from 'axios';
import { API_URL } from './viteEnv';
import type { Cart, CheckoutSession, Order, Product } from './types';

export const http = axios.create({ baseURL: API_URL });

export const getProducts = () => http.get<Product[]>('/products').then((r) => r.data);

export const getProduct = (id: string) => http.get<Product>(`/products/${id}`).then((r) => r.data);

export const createCart =() => http.post<Cart>('/cart').then((r) => r.data);

export const getCart = (cartId: string) => http.get<Cart>(`/cart/${cartId}`).then((r) => r.data);

export const addToCart = (cartId: string, productId: string, quantity = 1) =>
  http.post<Cart>(`/cart/${cartId}/items`, { productId, quantity }).then((r) => r.data);

export const updateCartItem = (cartId: string, productId: string, quantity: number) =>
  http.patch<Cart>(`/cart/${cartId}/items/${productId}`, { quantity }).then((r) => r.data);

export const removeCartItem = (cartId: string, productId: string) =>
  http.delete<Cart>(`/cart/${cartId}/items/${productId}`).then((r) => r.data);

export const createCheckout = (cartId: string) =>
  http.post<CheckoutSession>('/checkout', { cartId }).then((r) => r.data);

export const getOrder = (orderId: string) => http.get<Order>(`/orders/${orderId}`).then((r) => r.data);

// Prefers the API's { error } message over axios' generic "Request failed with status code 400"
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) return err.response?.data?.error ?? err.message;
  return err instanceof Error ? err.message : 'Erreur inattendue';
}
