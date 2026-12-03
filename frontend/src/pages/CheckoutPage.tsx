import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { createCheckout, errorMessage } from '../api';
import { STRIPE_PUBLISHABLE_KEY } from '../viteEnv';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
import type { CheckoutSession } from '../types';

// Loaded once, outside the component, as recommended by Stripe
const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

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
      <p>
        Votre panier est vide. <Link to="/">Retour au catalogue</Link>
      </p>
    );
  }
  if (error) {
    return (
      <p role="alert" className="error">
        {error} <Link to="/cart">Retour au panier</Link>
      </p>
    );
  }
  if (!session) return <p role="status">Préparation du paiement…</p>;

  return (
    <section className="checkout">
      <h1>Paiement</h1>
      <p>
        Montant à payer : <strong>{formatPrice(total)}</strong>
      </p>
      <Elements stripe={stripePromise} options={{ clientSecret: session.clientSecret }}>
        <PaymentForm orderId={session.orderId} />
      </Elements>
      <p className="muted">Mode test : carte 4242 4242 4242 4242, date future, CVC quelconque.</p>
    </section>
  );
}

function PaymentForm({ orderId }: { orderId: string }) {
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
      <button type="submit" disabled={!stripe || submitting}>
        {submitting ? 'Paiement en cours…' : 'Payer'}
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </form>
  );
}
