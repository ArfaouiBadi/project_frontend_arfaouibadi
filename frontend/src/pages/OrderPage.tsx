import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage, getOrder } from '../api';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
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

  if (error) return <p role="alert" className="error">{error}</p>;
  if (!order) return <p role="status">Chargement de la commande…</p>;

  return (
    <section>
      <h1>Commande n° {order._id.slice(-8).toUpperCase()}</h1>
      {order.status === 'paid' && <p className="success">Merci ! Votre paiement est confirmé.</p>}
      {order.status === 'pending' && <p role="status">Paiement en cours de confirmation…</p>}
      {order.status === 'failed' && (
        <p className="error">
          Le paiement a échoué. <Link to="/cart">Retour au panier</Link>
        </p>
      )}
      <table className="cart">
        <tbody>
          {order.items.map((i) => (
            <tr key={i.product}>
              <td>{i.name}</td>
              <td>× {i.quantity}</td>
              <td>{formatPrice(i.price * i.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="summary">
        Total : <strong>{formatPrice(order.total)}</strong>
      </p>
      <Link to="/">Continuer mes achats</Link>
    </section>
  );
}
