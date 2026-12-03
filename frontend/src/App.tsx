import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { useCart } from './context/CartContext';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderPage from './pages/OrderPage';
import AuthPage from './pages/AuthPage';
import AccountPage from './pages/AccountPage';
import RequireAuth from './components/RequireAuth';
import AdminLayout from './pages/admin/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import AdminProducts from './pages/admin/AdminProducts';
import AdminOrders from './pages/admin/AdminOrders';
import AdminUsers from './pages/admin/AdminUsers';

export default function App() {
  const { error } = useCart();
  const { pathname } = useLocation();

  // React Router keeps the scroll position between pages; start each page at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Header />
      {error && (
        <p role="alert" className="toast error">
          {error}
        </p>
      )}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:orderId" element={<OrderPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route
            path="/account"
            element={
              <RequireAuth>
                <AccountPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth admin>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<AdminOverview />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="users" element={<AdminUsers />} />
          </Route>
          <Route
            path="*"
            element={
              <p className="container state">
                Page introuvable. <Link to="/">Retour au catalogue</Link>
              </p>
            }
          />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>TechShop, projet de workshop fullstack. Paiements en mode test Stripe : aucune carte réelle n'est débitée.</p>
          <p className="muted">Photos produits : DummyJSON. Animations : GSAP et React Bits.</p>
        </div>
      </footer>
    </>
  );
}
