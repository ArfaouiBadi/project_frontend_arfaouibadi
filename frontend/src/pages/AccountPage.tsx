import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { errorMessage, getMyOrders } from '../api';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatPrice, orderNumber, STATUS_LABELS } from '../format';
import type { Order } from '../types';

function articles(order: Order) {
  const n = order.items.reduce((sum, i) => sum + i.quantity, 0);
  return `${n} article${n > 1 ? 's' : ''}`;
}

export default function AccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyOrders()
      .then(setOrders)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <section className="container account">
      <div className="account__head">
        <div>
          <h1>Mon compte</h1>
          <p className="account__name">{user?.name}</p>
          <p className="muted">{user?.email}</p>
        </div>
        <button
          className="button button--ghost"
          onClick={() => {
            logout();
            navigate('/');
          }}
        >
          Se déconnecter
        </button>
      </div>

      <h2 className="section-title">Mes commandes</h2>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!orders && !error && <p role="status">Chargement des commandes…</p>}
      {orders?.length === 0 && (
        <p>
          Vous n'avez pas encore passé de commande. <Link to="/">Voir le catalogue</Link>
        </p>
      )}
      {orders && orders.length > 0 && (
        <ul className="order-list">
          {orders.map((o) => (
            <li key={o._id}>
              <Link to={`/orders/${o._id}`} className="order-list__row">
                <span className="order-list__number">N° {orderNumber(o._id)}</span>
                <span className="muted">{formatDateTime(o.createdAt)}</span>
                <span className="muted">{articles(o)}</span>
                <span className={`status status--${o.status}`}>{STATUS_LABELS[o.status]}</span>
                <span className="price">{formatPrice(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
