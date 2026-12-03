import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../src/api';
import CartPage from '../src/pages/CartPage';
import { cart, product, renderPage } from './utils';

jest.mock('../src/api', () => ({
  ...jest.requireActual('../src/api'),
  getCart: jest.fn(),
  updateCartItem: jest.fn(),
  removeCartItem: jest.fn(),
}));
const mocked = jest.mocked(api);

const laptop = product();
const mouse = product({ _id: 'p2', name: 'Mouse', price: 2500, stock: 2 });

function renderWithCart(items = [{ product: laptop, quantity: 1 }, { product: mouse, quantity: 2 }]) {
  localStorage.setItem('cartId', 'cart1');
  mocked.getCart.mockResolvedValue(cart(items));
  renderPage(<CartPage />);
}

describe('CartPage', () => {
  it('shows an empty state when there is no cart', () => {
    renderPage(<CartPage />);
    expect(screen.getByText('Votre panier est vide.')).toBeInTheDocument();
    expect(mocked.getCart).not.toHaveBeenCalled();
  });

  it('lists the items and the total', async () => {
    renderWithCart();
    expect(await screen.findByText('Laptop Pro')).toBeInTheDocument();
    expect(screen.getByText('Mouse')).toBeInTheDocument();
    // 1299.00 + 2 × 25.00
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/1\s349,00\s€/);
  });

  it('increases the quantity', async () => {
    renderWithCart();
    mocked.updateCartItem.mockResolvedValue(cart([{ product: laptop, quantity: 2 }]));
    await userEvent.click(await screen.findByRole('button', { name: 'Augmenter la quantité de Laptop Pro' }));
    expect(mocked.updateCartItem).toHaveBeenCalledWith('cart1', 'p1', 2);
  });

  it('cannot go above the stock or below 1', async () => {
    renderWithCart();
    expect(await screen.findByRole('button', { name: 'Augmenter la quantité de Mouse' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Diminuer la quantité de Laptop Pro' })).toBeDisabled();
  });

  it('removes an item', async () => {
    renderWithCart([{ product: laptop, quantity: 1 }]);
    mocked.removeCartItem.mockResolvedValue(cart([]));
    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer' }));
    expect(mocked.removeCartItem).toHaveBeenCalledWith('cart1', 'p1');
    expect(await screen.findByText('Votre panier est vide.')).toBeInTheDocument();
  });

  it('forgets a cart that no longer exists on the server', async () => {
    localStorage.setItem('cartId', 'expired');
    mocked.getCart.mockRejectedValue(new Error('Cart not found'));
    renderPage(<CartPage />);
    await screen.findByText('Votre panier est vide.');
    await new Promise((r) => setTimeout(r, 0));
    expect(localStorage.getItem('cartId')).toBeNull();
  });
});
