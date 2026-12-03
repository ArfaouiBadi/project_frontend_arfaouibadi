import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage, getAdminStats } from '../../api';
import { formatPrice } from '../../format';
import { canAnimate, gsap, useGSAP } from '../../lib/motion';
import type { AdminStats } from '../../types';
import RevenueChart from './RevenueChart';

// Counts up from 0 to the value once, then shows the formatted number
function KpiValue({ value, format }: { value: number; format: (n: number) => string }) {
  const el = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      if (!canAnimate() || !el.current) return;
      const counter = { n: 0 };
      gsap.to(counter, {
        n: value,
        duration: 1.2,
        ease: 'power3.out',
        onUpdate: () => {
          if (el.current) el.current.textContent = format(Math.round(counter.n));
        },
      });
    },
    { dependencies: [value] },
  );
  return <span ref={el}>{format(value)}</span>;
}

const count = (n: number) => n.toLocaleString('fr-FR');

export default function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminStats()
      .then(setStats)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p role="alert" className="error">{error}</p>;
  if (!stats) return <p role="status">Chargement des statistiques…</p>;

  const basket = stats.paidOrders ? Math.round(stats.revenue / stats.paidOrders) : 0;

  return (
    <>
      <h1 className="admin__heading">Vue d'ensemble</h1>
      <div className="kpis">
        <div className="kpi">
          <p className="kpi__label">Chiffre d'affaires</p>
          <p className="kpi__value">
            <KpiValue value={stats.revenue} format={formatPrice} />
          </p>
        </div>
        <div className="kpi">
          <p className="kpi__label">Commandes payées</p>
          <p className="kpi__value">
            <KpiValue value={stats.paidOrders} format={count} />
          </p>
        </div>
        <div className="kpi">
          <p className="kpi__label">Panier moyen</p>
          <p className="kpi__value">
            <KpiValue value={basket} format={formatPrice} />
          </p>
        </div>
        <div className="kpi">
          <p className="kpi__label">Clients inscrits</p>
          <p className="kpi__value">
            <KpiValue value={stats.customers} format={count} />
          </p>
        </div>
      </div>
      {stats.pendingOrders > 0 && (
        <p className="admin__notice">
          {stats.pendingOrders} commande{stats.pendingOrders > 1 ? 's' : ''} en attente de paiement.{' '}
          <Link to="/admin/orders?status=pending">Voir les commandes</Link>
        </p>
      )}

      <section className="panel">
        <h2>Chiffre d'affaires des 14 derniers jours</h2>
        <RevenueChart data={stats.revenueByDay} />
      </section>

      <div className="panel-grid">
        <section className="panel">
          <h2>Meilleures ventes</h2>
          {stats.bestSellers.length === 0 ? (
            <p className="muted">Aucune vente payée pour le moment.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th className="num">Vendus</th>
                  <th className="num">Chiffre d'affaires</th>
                </tr>
              </thead>
              <tbody>
                {stats.bestSellers.map((p) => (
                  <tr key={p._id}>
                    <td>{p.name}</td>
                    <td className="num">{p.quantity}</td>
                    <td className="num">{formatPrice(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="panel">
          <h2>Stock faible</h2>
          {stats.lowStock.length === 0 ? (
            <p className="muted">Tous les produits ont plus de 3 unités en stock.</p>
          ) : (
            <ul className="stock-list">
              {stats.lowStock.map((p) => (
                <li key={p._id}>
                  <img src={p.image} alt="" />
                  <span>
                    {p.name}
                    <span className={p.stock === 0 ? 'stock stock--out' : 'stock stock--low'}>
                      {p.stock === 0 ? 'Épuisé' : `${p.stock} restant${p.stock > 1 ? 's' : ''}`}
                    </span>
                  </span>
                  <Link to={`/admin/products?edit=${p._id}`}>Réapprovisionner</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
