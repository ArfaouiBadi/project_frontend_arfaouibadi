import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage, getOrder } from '../api';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
import { canAnimate, gsap, useGSAP } from '../lib/motion';
import type { Order } from '../types';

const POLL_MS = 2000;
const MAX_POLLS = 10;

// Confirmation page (Stripe return_url) and order tracking page.
// The order is marked paid by the webhook, which can arrive a little after the redirect: poll until it does.
export default function OrderPage() {
  const { orderId = '' } = useParams();
  const { clear } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    let polls = 0;
    let timer: ReturnType<typeof setTimeout>;

    const load = () =>
      getOrder(orderId)
        .then((o) => {
          if (!active) return;
          setOrder(o);
          if (o.status === 'paid') clear();
          else if (o.status === 'pending' && ++polls < MAX_POLLS) timer = setTimeout(load, POLL_MS);
        })
        .catch((err) => active && setError(errorMessage(err)));

    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId, clear]);

  // When the payment is confirmed, the circle and the check mark draw themselves
  const paid = order?.status === 'paid';
  useGSAP(
    () => {
      if (!paid || !canAnimate()) return;
      gsap
        .timeline()
        .fromTo('.order__check circle', { strokeDashoffset: 176 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' })
        .fromTo('.order__check path', { strokeDashoffset: 40 }, { strokeDashoffset: 0, duration: 0.4, ease: 'power2.out' })
        .from('.order__check', { scale: 0.6, duration: 0.6, ease: 'back.out(2.5)' }, 0)
        .from('.order__lines li', { opacity: 0, y: 12, stagger: 0.06, duration: 0.4 }, 0.5);
    },
    { dependencies: [paid], scope: card },
  );

  if (error) {
    return (
      <section className="container order">
        <p role="alert" className="error">
          {error}
        </p>
      </section>
    );
  }
  if (!order) return <p role="status" className="container state">Chargement de la commande…</p>;

  return (
    <section className="container order">
      <h1>Commande n° {order._id.slice(-8).toUpperCase()}</h1>
      <div className="order__card" ref={card}>
        {paid && (
          <div className="order__status success">
            <svg className="order__check" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="176" />
              <path
                d="M20 33l8 8 16-17"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="40"
              />
            </svg>
            <p>Merci ! Votre paiement est confirmé.</p>
          </div>
        )}
        {order.status === 'pending' && (
          <p role="status" className="order__status">
            Paiement en cours de confirmation…
          </p>
        )}
        {order.status === 'failed' && (
          <p className="order__status error">
            Le paiement a échoué. <Link to="/cart">Retour au panier</Link>
          </p>
        )}

        <ul className="summary-items order__lines">
          {order.items.map((i) => (
            <li key={i.product}>
              <span aria-hidden="true" />
              <span>
                {i.name} <span className="muted">× {i.quantity}</span>
              </span>
              <span className="price">{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="summary-card__row summary-card__total">
          <span>Total payé</span>
          <strong className="price">{formatPrice(order.total)}</strong>
        </div>
        <Link to="/" className="button">
          Continuer mes achats
        </Link>
      </div>
    </section>
  );
}
