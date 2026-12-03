import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { errorMessage, getProducts } from '../api';
import ProductCard from '../components/ProductCard';
import { canAnimate, Flip, gsap, useGSAP } from '../lib/motion';
import type { Product } from '../types';

gsap.registerPlugin(ScrollTrigger);

const ALL = 'Tout';
const CATEGORY_ORDER = ['Ordinateurs', 'Smartphones', 'Tablettes', 'Audio', 'Accessoires'];
const rank = (c: string) => (CATEGORY_ORDER.indexOf(c) + 1 || CATEGORY_ORDER.length + 1);

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState(ALL);
  const grid = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const categories = [ALL, ...[...new Set(products.map((p) => p.category))].sort((a, b) => rank(a) - rank(b))];
  const visible = category === ALL ? products : products.filter((p) => p.category === category);

  // Cards reveal in batches as they scroll into view
  useGSAP(
    () => {
      if (!products.length || !canAnimate()) return;
      const items = gsap.utils.toArray<HTMLElement>('.product-item');
      gsap.set(items, { opacity: 0, y: 48 });
      ScrollTrigger.batch(items, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07, overwrite: true }),
      });
    },
    { scope: grid, dependencies: [products] },
  );

  // Filtering keeps every card mounted and toggles `hidden`, so Flip can animate both ways
  const { contextSafe } = useGSAP({ scope: grid });
  const choose = contextSafe((next: string) => {
    if (next === category) return;
    if (canAnimate() && grid.current) flipState.current = Flip.getState(grid.current.children);
    setCategory(next);
  });

  useGSAP(
    () => {
      const state = flipState.current;
      if (!state) return;
      flipState.current = null;
      Flip.from(state, {
        duration: 0.7,
        ease: 'power3.inOut',
        scale: true,
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, delay: 0.15 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.35 }),
      });
    },
    { dependencies: [category], scope: grid },
  );

  if (loading) return <p role="status" className="state">Chargement des produits…</p>;
  if (error) return <p role="alert" className="state error">Impossible de charger les produits : {error}</p>;
  if (products.length === 0) return <p className="state">Aucun produit disponible pour le moment.</p>;

  return (
    <section className="catalogue" id="catalogue" aria-labelledby="catalogue-title">
      <div className="catalogue__head">
        <h2 id="catalogue-title">Catalogue</h2>
        <p className="muted">
          {visible.length} produit{visible.length > 1 ? 's' : ''}
        </p>
      </div>
      <div className="filters" role="group" aria-label="Filtrer par catégorie">
        {categories.map((c) => (
          <button key={c} className="chip" aria-pressed={c === category} onClick={() => choose(c)}>
            {c}
          </button>
        ))}
      </div>
      <ul className="grid" ref={grid}>
        {products.map((p) => (
          <ProductCard key={p._id} product={p} hidden={category !== ALL && p.category !== category} />
        ))}
      </ul>
    </section>
  );
}
