import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="container admin">
      <aside className="admin__nav">
        <p className="admin__title">Administration</p>
        <nav aria-label="Administration">
          <NavLink to="/admin" end>
            Vue d'ensemble
          </NavLink>
          <NavLink to="/admin/products">Produits</NavLink>
          <NavLink to="/admin/orders">Commandes</NavLink>
          <NavLink to="/admin/users">Clients</NavLink>
        </nav>
      </aside>
      <div className="admin__content">
        <Outlet />
      </div>
    </div>
  );
}
