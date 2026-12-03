import { useEffect, useState } from 'react';
import { errorMessage, getProducts } from '../api';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';
import type { Product } from '../types';

export default function ProductsPage() {
  const { add } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p role="status">Chargement des produits…</p>;
  if (error) return <p role="alert" className="error">Impossible de charger les produits : {error}</p>;
  if (products.length === 0) return <p>Aucun produit disponible pour le moment.</p>;

  return (
    <section>
      <h1>Catalogue</h1>
      <ul className="grid">
        {products.map((p) => (
          <li key={p._id} className="card">
            <img src={p.image} alt={p.name} loading="lazy" />
            <div className="card-body">
              <span className="badge">{p.category}</span>
              <h2>{p.name}</h2>
              <p className="muted">{p.description}</p>
              <div className="card-footer">
                <strong>{formatPrice(p.price)}</strong>
                <button onClick={() => add(p._id)} disabled={p.stock === 0}>
                  {p.stock === 0 ? 'Rupture de stock' : 'Ajouter au panier'}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
