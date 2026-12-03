// Prices are integers in cents, as returned by the API
export interface Product {
  _id: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  image: string;
  images: string[];
  specs: { label: string; value: string }[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Cart {
  _id: string;
  items: CartItem[];
}

export interface OrderItem {
  product: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  _id: string;
  items: OrderItem[];
  total: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
}

export type OrderStatus = Order['status'];

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export interface AuthSession {
  token: string;
  user: User;
}

export interface AdminStats {
  revenue: number;
  paidOrders: number;
  pendingOrders: number;
  customers: number;
  revenueByDay: { date: string; revenue: number; orders: number }[];
  bestSellers: { _id: string; name: string; quantity: number; revenue: number }[];
  lowStock: Pick<Product, '_id' | 'name' | 'brand' | 'stock' | 'image'>[];
}

export interface AdminOrder extends Order {
  user?: { _id: string; name: string; email: string } | null;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: User['role'];
  createdAt: string;
  orders: number;
  spent: number;
}

export type ProductInput = Omit<Product, '_id'>;

export interface CheckoutSession {
  orderId: string;
  clientSecret: string;
}
