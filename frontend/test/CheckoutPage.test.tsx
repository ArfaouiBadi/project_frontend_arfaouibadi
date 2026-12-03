import type { ReactNode } from 'react';
import { screen } from '@testing-library/react';
import * as api from '../src/api';
import CheckoutPage from '../src/pages/CheckoutPage';
import { cart, product, renderPage } from './utils';

// Stripe is an external dependency: replace it with inert stand-ins
jest.mock('@stripe/stripe-js', () => ({ loadStripe: jest.fn(() => Promise.resolve(null)) }));
jest.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }: { children: ReactNode }) => <>{children}</>,
  PaymentElement: () => <div data-testid="payment-element" />,
  useStripe: () => null,
  useElements: () => null,
}));
jest.mock('../src/api', () => ({
  ...jest.requireActual('../src/api'),
  getCart: jest.fn(),
  createCheckout: jest.fn(),
}));
const mocked = jest.mocked(api);

function renderWithCart() {
  localStorage.setItem('cartId', 'cart1');
  mocked.getCart.mockResolvedValue(cart([{ product: product(), quantity: 1 }]));
  renderPage(<CheckoutPage />);
}

describe('CheckoutPage', () => {
  it('creates the order once and shows the Stripe payment form', async () => {
    mocked.createCheckout.mockResolvedValue({ orderId: 'o1', clientSecret: 'pi_secret' });
    renderWithCart();

    expect(await screen.findByTestId('payment-element')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Payer 1\s299,00\s€$/ })).toBeDisabled(); // Stripe not loaded
    expect(mocked.createCheckout).toHaveBeenCalledTimes(1);
    expect(mocked.createCheckout).toHaveBeenCalledWith('cart1');
  });

  it('shows the API error when checkout fails', async () => {
    mocked.createCheckout.mockRejectedValue(new Error('Not enough stock for "Laptop Pro"'));
    renderWithCart();
    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough stock');
  });

  it('does not call the API with an empty cart', () => {
    renderPage(<CheckoutPage />);
    expect(screen.getByText(/Votre panier est vide/)).toBeInTheDocument();
    expect(mocked.createCheckout).not.toHaveBeenCalled();
  });
});
