import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { loadStripe, type Appearance } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { createCheckout, errorMessage } from '../api';
import { STRIPE_PUBLISHABLE_KEY } from '../viteEnv';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
import type { CheckoutSession } from '../types';

// Loaded once, outside the component, as recommended by Stripe
const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

// Stripe's payment form styled with the shop's colors and typeface
const appearance: Appearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#3246ff',
    colorText: '#0e1633',
    colorDanger: '#e5482b',
    fontFamily: 'Archivo, system-ui, sans-serif',
    borderRadius: '12px',
  },
};
const fonts = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600&display=swap' }];

export default function CheckoutPage() {
  const { cart, total } = useCart();
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  // StrictMode runs effects twice in dev; the ref keeps us from creating two orders
  const started = useRef(false);

  useEffect(() => {
    if (!cart?.items.length || started.current) return;
    started.current = true;
    createCheckout(cart._id)
      .then(setSession)
      .catch((err) => setError(errorMessage(err)));
  }, [cart]);

  if (!cart?.items.length) {
    return (
      <section className="container empty">
        <h1>Paiement</h1>
        <p>
          Votre panier est vide. <Link to="/">Retour au catalogue</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="container checkout">
      <h1>Paiement</h1>
      <div className="checkout__layout">
        <div className="payment-card">
          {error ? (
            <p role="alert" className="error">
              {error} <Link to="/cart">Retour au panier</Link>
            </p>
          ) : !session ? (
            <p role="status">Préparation du paiement…</p>
          ) : (
            <Elements stripe={stripePromise} options={{ clientSecret: session.clientSecret, appearance, fonts }}>
              <PaymentForm orderId={session.orderId} total={total} />
            </Elements>
          )}
        </div>

        <aside className="summary-card">
          <h2>Votre commande</h2>
          <ul className="summary-items">
            {cart.items.map(({ product, quantity }) => (
              <li key={product._id}>
                <img src={product.image} alt="" />
                <span>
                  {product.name} <span className="muted">× {quantity}</span>
                </span>
                <span className="price">{formatPrice(product.price * quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="summary-card__row">
            <span>Livraison</span>
            <span>Offerte</span>
          </div>
          <div className="summary-card__row summary-card__total">
            <span>Total</span>
            <strong className="price">{formatPrice(total)}</strong>
          </div>
          <p className="test-card">
            Mode test Stripe : carte 4242 4242 4242 4242, n'importe quelle date future et n'importe quel CVC.
          </p>
        </aside>
      </div>
    </section>
  );
}

function PaymentForm({ orderId, total }: { orderId: string; total: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/orders/${orderId}` },
    });
    // Only reached when the payment fails immediately; on success Stripe redirects to return_url
    setError(result.error.message ?? 'Le paiement a échoué.');
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit" className="button button--large" disabled={!stripe || submitting}>
        {submitting ? 'Paiement en cours…' : `Payer ${formatPrice(total)}`}
      </button>
    </form>
  );
}
