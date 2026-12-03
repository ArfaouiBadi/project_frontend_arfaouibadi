import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
import { canAnimate, gsap, useGSAP } from '../lib/motion';

export default function CartPage() {
  const { cart, total, update, remove } = useCart();
  const list = useRef<HTMLUListElement>(null);
  const { contextSafe } = useGSAP({ scope: list });

  // The row slides out and collapses before the item is removed
  const removeItem = contextSafe((productId: string, row: HTMLElement | null) => {
    if (!row || !canAnimate()) return void remove(productId);
    gsap
      .timeline({ onComplete: () => void remove(productId) })
      .to(row, { x: -40, opacity: 0, duration: 0.3, ease: 'power2.in' })
      .to(row, { height: 0, paddingTop: 0, paddingBottom: 0, marginBottom: 0, duration: 0.3, ease: 'power2.inOut' });
  });

  if (!cart?.items.length) {
    return (
      <section className="container empty">
        <h1>Panier</h1>
        <p>Votre panier est vide.</p>
        <Link to="/" className="button">
          Voir le catalogue
        </Link>
      </section>
    );
  }

  return (
    <section className="container cart-page">
      <h1>Panier</h1>
      <div className="cart-page__layout">
        <ul className="cart-list" ref={list}>
          {cart.items.map(({ product, quantity }) => (
            <li key={product._id} className="cart-row">
              <Link to={`/products/${product._id}`} className="cart-row__media" tabIndex={-1} aria-hidden="true">
                <img src={product.image} alt="" />
              </Link>
              <div className="cart-row__info">
                <p className="cart-row__brand">{product.brand}</p>
                <Link to={`/products/${product._id}`} className="cart-row__name">
                  {product.name}
                </Link>
                <p className="muted">{formatPrice(product.price)} l'unité</p>
              </div>
              <div className="qty">
                <button
                  aria-label={`Diminuer la quantité de ${product.name}`}
                  onClick={() => update(product._id, quantity - 1)}
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span aria-live="polite">{quantity}</span>
                <button
                  aria-label={`Augmenter la quantité de ${product.name}`}
                  onClick={() => update(product._id, quantity + 1)}
                  disabled={quantity >= product.stock}
                >
                  +
                </button>
              </div>
              <p className="cart-row__subtotal price">{formatPrice(product.price * quantity)}</p>
              <button className="link-button" onClick={(e) => removeItem(product._id, e.currentTarget.closest('li'))}>
                Supprimer
              </button>
            </li>
          ))}
        </ul>

        <aside className="summary-card">
          <h2>Récapitulatif</h2>
          <div className="summary-card__row">
            <span>Livraison</span>
            <span>Offerte</span>
          </div>
          <div className="summary-card__row summary-card__total">
            <span>Total</span>
            <strong className="price" data-testid="cart-total">
              {formatPrice(total)}
            </strong>
          </div>
          <Link className="button button--large" to="/checkout">
            Passer au paiement
          </Link>
        </aside>
      </div>
    </section>
  );
}
