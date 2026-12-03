import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage, getProduct } from '../api';
import AnimatedContent from '../components/reactbits/AnimatedContent';
import StockNote from '../components/StockNote';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
import { canAnimate, flyToCart, gsap, useGSAP } from '../lib/motion';
import type { Product } from '../types';

export default function ProductPage() {
  const { id = '' } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setProduct(null);
    setError(null);
    setActive(0);
    getProduct(id)
      .then(setProduct)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  // Each photo change (and the first load) eases the new image in
  useGSAP(
    () => {
      if (!img.current || !canAnimate()) return;
      gsap.fromTo(img.current, { opacity: 0, scale: 0.94, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: 'expo.out' });
    },
    { dependencies: [active, product?._id], scope: stage },
  );

  if (error) {
    return (
      <div className="container">
        <p role="alert" className="state error">
          {error} <Link to="/">Retour au catalogue</Link>
        </p>
      </div>
    );
  }
  if (!product) return <p role="status" className="state container">Chargement du produit…</p>;

  const images = product.images.length ? product.images : [product.image];
  const soldOut = product.stock === 0;

  return (
    <div className="container product-page">
      <Link to="/" className="back-link">
        Retour au catalogue
      </Link>
      <div className="product-page__layout">
        <div className="gallery" ref={stage}>
          <div className="gallery__stage">
            <img ref={img} src={images[active]} alt={product.name} />
          </div>
          {images.length > 1 && (
            <div className="gallery__thumbs" role="group" aria-label="Photos du produit">
              {images.map((src, i) => (
                <button
                  key={src}
                  className="gallery__thumb"
                  aria-pressed={i === active}
                  aria-label={`Photo ${i + 1} sur ${images.length}`}
                  onClick={() => setActive(i)}
                >
                  <img src={src} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product-info">
          <p className="product-info__brand">{product.brand}</p>
          <h1 className="product-info__name">{product.name}</h1>
          <p className="product-info__price price">{formatPrice(product.price)}</p>
          <StockNote stock={product.stock} />
          <p className="product-info__description">{product.description}</p>
          <button
            className="button button--large"
            disabled={soldOut}
            onClick={() => {
              flyToCart(img.current);
              add(product._id);
            }}
          >
            {soldOut ? 'Rupture de stock' : 'Ajouter au panier'}
          </button>

          {product.specs.length > 0 && (
            <AnimatedContent distance={40} duration={0.9} ease="expo.out" stagger={0.06} threshold={0.05}>
              <h2 className="specs__title">Caractéristiques</h2>
              <dl className="specs">
                {product.specs.map((s) => (
                  <div key={s.label} className="specs__row">
                    <dt>{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
            </AnimatedContent>
          )}
        </div>
      </div>
    </div>
  );
}
