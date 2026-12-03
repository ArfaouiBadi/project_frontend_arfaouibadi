import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { useCart } from './context/CartContext';
import ProductsPage from './pages/ProductsPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderPage from './pages/OrderPage';

export default function App() {
  const { count, error } = useCart();

  return (
    <>
      <header className="header">
        <Link to="/" className="logo">
          TechShop
        </Link>
        <nav>
          <NavLink to="/" end>
            Catalogue
          </NavLink>
          <NavLink to="/cart">Panier ({count})</NavLink>
        </nav>
      </header>
      <main className="container">
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <Routes>
          <Route path="/" element={<ProductsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:orderId" element={<OrderPage />} />
          <Route
            path="*"
            element={
              <p>
                Page introuvable. <Link to="/">Retour au catalogue</Link>
              </p>
            }
          />
        </Routes>
      </main>
    </>
  );
}
