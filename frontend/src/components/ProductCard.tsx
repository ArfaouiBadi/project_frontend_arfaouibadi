import { useRef } from 'react';
import { Link } from 'react-router-dom';
import SpotlightCard from './reactbits/SpotlightCard';
import StockNote from './StockNote';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
import { flyToCart } from '../lib/motion';
import type { Product } from '../types';

export default function ProductCard({ product, hidden }: { product: Product; hidden?: boolean }) {
  const { add } = useCart();
  const img = useRef<HTMLImageElement>(null);
  const soldOut = product.stock === 0;
  const href = `/products/${product._id}`;

  const handleAdd = () => {
    flyToCart(img.current);
    add(product._id);
  };

  return (
    <li className="product-item" hidden={hidden} data-flip-id={product._id}>
      <SpotlightCard className="product-card" theme="light" spotlightColor="rgba(50, 70, 255, 0.35)" spotlightSize={260}>
        {/* Duplicate of the title link, hidden from assistive tech to avoid announcing it twice */}
        <Link to={href} className="product-card__media" tabIndex={-1} aria-hidden="true">
          <img ref={img} src={product.image} alt={product.name} loading="lazy" />
        </Link>
        <div className="product-card__body">
          <p className="product-card__brand">{product.brand}</p>
          <h3 className="product-card__name">
            <Link to={href}>{product.name}</Link>
          </h3>
          <StockNote stock={product.stock} />
          <div className="product-card__footer">
            <span className="price">{formatPrice(product.price)}</span>
            <button className="button button--small" onClick={handleAdd} disabled={soldOut}>
              {soldOut ? 'Rupture de stock' : 'Ajouter au panier'}
            </button>
          </div>
        </div>
      </SpotlightCard>
    </li>
  );
}
