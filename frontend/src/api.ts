import axios from 'axios';
import { API_URL } from './viteEnv';
import type {
  AdminOrder,
  AdminStats,
  AdminUser,
  AuthSession,
  Cart,
  CheckoutSession,
  Order,
  OrderStatus,
  Product,
  ProductInput,
  User,
} from './types';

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

// ---------- Accounts ----------

export function setAuthToken(token: string | null) {
  if (token) http.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete http.defaults.headers.common.Authorization;
}

export const login = (email: string, password: string) =>
  http.post<AuthSession>('/auth/login', { email, password }).then((r) => r.data);

export const register = (name: string, email: string, password: string) =>
  http.post<AuthSession>('/auth/register', { name, email, password }).then((r) => r.data);

export const getMe = () => http.get<User>('/auth/me').then((r) => r.data);

export const getMyOrders = () => http.get<Order[]>('/orders/mine').then((r) => r.data);

// ---------- Admin ----------

export const getAdminStats = () => http.get<AdminStats>('/admin/stats').then((r) => r.data);

export const getAdminOrders = (status?: OrderStatus) =>
  http.get<AdminOrder[]>('/admin/orders', { params: status ? { status } : {} }).then((r) => r.data);

export const getAdminUsers = () => http.get<AdminUser[]>('/admin/users').then((r) => r.data);

export const createProduct = (input: ProductInput) => http.post<Product>('/admin/products', input).then((r) => r.data);

export const updateProduct = (id: string, input: ProductInput) =>
  http.put<Product>(`/admin/products/${id}`, input).then((r) => r.data);

export const deleteProduct = (id: string) => http.delete(`/admin/products/${id}`);

// Prefers the API's { error } message over axios' generic "Request failed with status code 400"
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) return err.response?.data?.error ?? err.message;
  return err instanceof Error ? err.message : 'Erreur inattendue';
}
