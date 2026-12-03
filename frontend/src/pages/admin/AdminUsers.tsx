import { useEffect, useState } from 'react';
import { errorMessage, getAdminUsers } from '../../api';
import { formatDate, formatPrice } from '../../format';
import type { AdminUser } from '../../types';

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminUsers()
      .then(setUsers)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p role="alert" className="error">{error}</p>;
  if (!users) return <p role="status">Chargement des clients…</p>;

  return (
    <>
      <h1 className="admin__heading">Clients</h1>
      <p className="muted admin__sub">
        {users.length} compte{users.length > 1 ? 's' : ''}. Les commandes passées sans compte n'apparaissent pas ici.
      </p>
      <div className="panel table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>E-mail</th>
              <th>Rôle</th>
              <th>Inscrit le</th>
              <th className="num">Commandes payées</th>
              <th className="num">Total dépensé</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`status ${u.role === 'admin' ? 'status--admin' : 'status--customer'}`}>
                    {u.role === 'admin' ? 'Admin' : 'Client'}
                  </span>
                </td>
                <td>{formatDate(u.createdAt)}</td>
                <td className="num">{u.orders}</td>
                <td className="num">{formatPrice(u.spent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
