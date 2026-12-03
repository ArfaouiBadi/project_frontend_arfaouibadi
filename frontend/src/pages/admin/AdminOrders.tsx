import { Fragment, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { errorMessage, getAdminOrders } from '../../api';
import { formatDateTime, formatPrice, orderNumber, STATUS_LABELS } from '../../format';
import type { AdminOrder, OrderStatus } from '../../types';

const FILTERS: { value: OrderStatus | ''; label: string }[] = [
  { value: '', label: 'Toutes' },
  { value: 'paid', label: 'Payées' },
  { value: 'pending', label: 'En attente' },
  { value: 'failed', label: 'Échouées' },
];

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as OrderStatus | '';
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    setOrders(null);
    setError(null);
    getAdminOrders(status || undefined)
      .then(setOrders)
      .catch((err) => setError(errorMessage(err)));
  }, [status]);

  return (
    <>
      <h1 className="admin__heading">Commandes</h1>
      <div className="filters" role="group" aria-label="Filtrer par statut">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            className="chip"
            aria-pressed={f.value === status}
            onClick={() => setParams(f.value ? { status: f.value } : {})}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!orders && !error && <p role="status">Chargement des commandes…</p>}
      {orders?.length === 0 && <p className="muted">Aucune commande pour ce filtre.</p>}
      {orders && orders.length > 0 && (
        <div className="panel table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Date</th>
                <th>Client</th>
                <th className="num">Articles</th>
                <th className="num">Total</th>
                <th>Statut</th>
                <th>
                  <span className="visually-hidden">Détails</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <Fragment key={o._id}>
                  <tr>
                    <td className="mono-ish">{orderNumber(o._id)}</td>
                    <td>{formatDateTime(o.createdAt)}</td>
                    <td>
                      {o.user ? (
                        <>
                          {o.user.name}
                          <span className="muted block">{o.user.email}</span>
                        </>
                      ) : (
                        <span className="muted">Invité</span>
                      )}
                    </td>
                    <td className="num">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td className="num">{formatPrice(o.total)}</td>
                    <td>
                      <span className={`status status--${o.status}`}>{STATUS_LABELS[o.status]}</span>
                    </td>
                    <td className="actions">
                      <button
                        className="link-button"
                        aria-expanded={open === o._id}
                        onClick={() => setOpen(open === o._id ? null : o._id)}
                      >
                        {open === o._id ? 'Masquer' : 'Détails'}
                      </button>
                    </td>
                  </tr>
                  {open === o._id && (
                    <tr className="details-row">
                      <td colSpan={7}>
                        <ul>
                          {o.items.map((i) => (
                            <li key={i.product}>
                              <span>
                                {i.name} <span className="muted">× {i.quantity}</span>
                              </span>
                              <span>{formatPrice(i.price * i.quantity)}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
