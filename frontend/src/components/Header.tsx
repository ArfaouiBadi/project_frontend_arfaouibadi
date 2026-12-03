import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Header() {
  const { count } = useCart();
  const { user } = useAuth();

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link to="/" className="wordmark">
          TechShop
        </Link>
        <nav aria-label="Navigation principale">
          <NavLink to="/" end>
            Catalogue
          </NavLink>
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          {user ? <NavLink to="/account">Mon compte</NavLink> : <NavLink to="/login">Connexion</NavLink>}
          {/* id is the landing target of the fly-to-cart animation (lib/motion.ts) */}
          <NavLink to="/cart" id="cart-button" className="cart-link" aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="9.5" cy="19.5" r="1.4" fill="currentColor" />
              <circle cx="17" cy="19.5" r="1.4" fill="currentColor" />
            </svg>
            <span>Panier</span>
            <span className="cart-link__count" aria-hidden="true">
              {count}
            </span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
