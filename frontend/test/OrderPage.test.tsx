import { screen } from '@testing-library/react';
import * as api from '../src/api';
import OrderPage from '../src/pages/OrderPage';
import type { Order } from '../src/types';
import { renderPage } from './utils';

jest.mock('../src/api', () => ({
  ...jest.requireActual('../src/api'),
  getOrder: jest.fn(),
  getCart: jest.fn(),
}));
const mocked = jest.mocked(api);

beforeEach(() => mocked.getCart.mockResolvedValue({ _id: 'cart1', items: [] }));

const order = (status: Order['status']): Order => ({
  _id: '665f1c2e9b1d4a0012abcdef',
  items: [{ product: 'p1', name: 'Laptop Pro', price: 129900, quantity: 1 }],
  total: 129900,
  currency: 'eur',
  status,
  createdAt: '2026-12-03T10:00:00Z',
});

const renderOrder = () => renderPage(<OrderPage />, { path: '/orders/:orderId', route: '/orders/665f1c2e9b1d4a0012abcdef' });

describe('OrderPage', () => {
  it('confirms a paid order and forgets the cart', async () => {
    localStorage.setItem('cartId', 'cart1');
    mocked.getOrder.mockResolvedValue(order('paid'));
    renderOrder();

    expect(await screen.findByText(/paiement est confirmé/)).toBeInTheDocument();
    expect(screen.getByText('Laptop Pro')).toBeInTheDocument();
    expect(mocked.getOrder).toHaveBeenCalledWith('665f1c2e9b1d4a0012abcdef');
    expect(localStorage.getItem('cartId')).toBeNull();
  });

  it('shows a failed payment and keeps the cart', async () => {
    localStorage.setItem('cartId', 'cart1');
    mocked.getOrder.mockResolvedValue(order('failed'));
    renderOrder();

    expect(await screen.findByText(/Le paiement a échoué/)).toBeInTheDocument();
    expect(localStorage.getItem('cartId')).toBe('cart1');
  });

  it('polls until the webhook marks the order paid', async () => {
    jest.useFakeTimers();
    mocked.getOrder.mockResolvedValueOnce(order('pending')).mockResolvedValueOnce(order('paid'));
    renderOrder();

    expect(await screen.findByText(/en cours de confirmation/)).toBeInTheDocument();
    await jest.advanceTimersByTimeAsync(2000);
    expect(await screen.findByText(/paiement est confirmé/)).toBeInTheDocument();
    expect(mocked.getOrder).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('shows an error for an unknown order', async () => {
    mocked.getOrder.mockRejectedValue(new Error('Order not found'));
    renderOrder();
    expect(await screen.findByRole('alert')).toHaveTextContent('Order not found');
  });
});
