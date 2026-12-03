import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { CartProvider } from '../src/context/CartContext';
import type { Cart, Product, User } from '../src/types';

export function renderPage(ui: ReactNode, { path = '/', route = '/', extraRoutes = null as ReactNode } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path={path} element={ui} />
            {extraRoutes}
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

export const user = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'Alice',
  email: 'alice@example.com',
  role: 'customer',
  ...overrides,
});

export const product = (overrides: Partial<Product> = {}): Product => ({
  _id: 'p1',
  name: 'Laptop Pro',
  brand: 'Acme',
  description: '16 GB RAM',
  images: ['laptop.png'],
  specs: [{ label: 'Mémoire', value: '16 Go' }],
  price: 129900,
  category: 'Laptops',
  stock: 5,
  image: 'laptop.png',
  ...overrides,
});

export const cart = (items: Cart['items'] = []): Cart => ({ _id: 'cart1', items });
