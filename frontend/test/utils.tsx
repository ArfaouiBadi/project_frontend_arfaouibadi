import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider } from '../src/context/CartContext';
import type { Cart, Product } from '../src/types';

export function renderPage(ui: ReactNode, { path = '/', route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <CartProvider>
        <Routes>
          <Route path={path} element={ui} />
        </Routes>
      </CartProvider>
    </MemoryRouter>,
  );
}

export const product = (overrides: Partial<Product> = {}): Product => ({
  _id: 'p1',
  name: 'Laptop Pro',
  description: '16 GB RAM',
  price: 129900,
  category: 'Laptops',
  stock: 5,
  image: 'laptop.png',
  ...overrides,
});

export const cart = (items: Cart['items'] = []): Cart => ({ _id: 'cart1', items });
