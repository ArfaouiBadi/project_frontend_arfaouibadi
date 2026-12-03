import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { createProduct, deleteProduct, errorMessage, getProducts, updateProduct } from '../../api';
import { formatPrice } from '../../format';
import type { Product, ProductInput } from '../../types';

const EMPTY: ProductInput = {
  name: '',
  brand: '',
  category: '',
  price: 0,
  stock: 0,
  image: '',
  images: [],
  description: '',
  specs: [],
};

// Specs are edited as one "Label : valeur" pair per line
const specsToText = (specs: Product['specs']) => specs.map((s) => `${s.label} : ${s.value}`).join('\n');
const textToSpecs = (text: string) =>
  text
    .split('\n')
    .map((line) => line.split(':'))
    .filter(([label, ...rest]) => label.trim() && rest.join(':').trim())
    .map(([label, ...rest]) => ({ label: label.trim(), value: rest.join(':').trim() }));
const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);

function ProductForm({
  product,
  categories,
  onSaved,
  onCancel,
}: {
  product: Product | null;
  categories: string[];
  onSaved: (p: Product) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const initial = product ?? { ...EMPTY, _id: '' };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const image = String(f.get('image')).trim();
    const gallery = lines(String(f.get('images')));
    const input: ProductInput = {
      name: String(f.get('name')).trim(),
      brand: String(f.get('brand')).trim(),
      category: String(f.get('category')).trim(),
      // The form shows euros, the API stores cents
      price: Math.round(Number(String(f.get('price')).replace(',', '.')) * 100),
      stock: Number(f.get('stock')),
      image,
      images: gallery.length ? gallery : [image],
      description: String(f.get('description')).trim(),
      specs: textToSpecs(String(f.get('specs'))),
    };
    setSaving(true);
    setError(null);
    try {
      onSaved(product ? await updateProduct(product._id, input) : await createProduct(input));
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form className="panel form product-form" onSubmit={handleSubmit} aria-label={product ? `Modifier ${product.name}` : 'Nouveau produit'}>
      <h2>{product ? `Modifier « ${product.name} »` : 'Nouveau produit'}</h2>
      <div className="form__grid">
        <label className="field">
          <span>Nom</span>
          <input name="name" required defaultValue={initial.name} />
        </label>
        <label className="field">
          <span>Marque</span>
          <input name="brand" defaultValue={initial.brand} />
        </label>
        <label className="field">
          <span>Catégorie</span>
          <input name="category" required list="categories" defaultValue={initial.category} />
          <datalist id="categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="field">
          <span>Prix (€)</span>
          <input
            name="price"
            required
            inputMode="decimal"
            pattern="\d+([.,]\d{1,2})?"
            title="Un montant en euros, par exemple 1299 ou 49,90"
            defaultValue={product ? String(product.price / 100).replace('.', ',') : ''}
          />
        </label>
        <label className="field">
          <span>Stock</span>
          <input name="stock" type="number" required min={0} step={1} defaultValue={initial.stock} />
        </label>
        <label className="field">
          <span>Photo principale (URL)</span>
          <input name="image" type="url" required defaultValue={initial.image} />
        </label>
      </div>
      <label className="field">
        <span>Galerie (une URL par ligne, optionnel)</span>
        <textarea name="images" rows={3} defaultValue={initial.images.join('\n')} />
      </label>
      <label className="field">
        <span>Description</span>
        <textarea name="description" rows={3} defaultValue={initial.description} />
      </label>
      <label className="field">
        <span>Caractéristiques (une par ligne, « Libellé : valeur »)</span>
        <textarea name="specs" rows={5} defaultValue={specsToText(initial.specs)} placeholder={'Écran : 13,3" Retina\nMémoire : 16 Go'} />
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="form__actions">
        <button type="submit" className="button" disabled={saving}>
          {saving ? 'Enregistrement…' : product ? 'Enregistrer les modifications' : 'Ajouter le produit'}
        </button>
        <button type="button" className="button button--ghost" onClick={onCancel}>
          Annuler
        </button>
      </div>
    </form>
  );
}

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  // Opened from the "Stock faible" list of the overview: /admin/products?edit=<id>
  useEffect(() => {
    const id = params.get('edit');
    const match = id && products?.find((p) => p._id === id);
    if (match) open(match);
  }, [params, products]);

  function open(target: Product | 'new') {
    setNotice(null);
    setEditing(target);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function close() {
    setEditing(null);
    if (params.has('edit')) setParams({}, { replace: true });
  }

  function saved(p: Product) {
    setProducts((list) => {
      const rest = (list ?? []).filter((x) => x._id !== p._id);
      return [...rest, p].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    });
    setNotice(`« ${p.name} » enregistré.`);
    close();
  }

  async function remove(p: Product) {
    if (!window.confirm(`Supprimer « ${p.name} » ? Il disparaîtra du catalogue et des paniers. Cette action est définitive.`)) return;
    try {
      await deleteProduct(p._id);
      setProducts((list) => list?.filter((x) => x._id !== p._id) ?? null);
      setNotice(`« ${p.name} » supprimé.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (error && !products) return <p role="alert" className="error">{error}</p>;
  if (!products) return <p role="status">Chargement des produits…</p>;

  const categories = [...new Set(products.map((p) => p.category))].sort();
  const q = query.trim().toLowerCase();
  const visible = q ? products.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)) : products;

  return (
    <>
      <div className="admin__toolbar">
        <h1 className="admin__heading">Produits</h1>
        <button className="button" onClick={() => open('new')}>
          Ajouter un produit
        </button>
      </div>

      {notice && (
        <p role="status" className="admin__notice admin__notice--success">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <div ref={formRef}>
        {editing && (
          <ProductForm
            key={editing === 'new' ? 'new' : editing._id}
            product={editing === 'new' ? null : editing}
            categories={categories}
            onSaved={saved}
            onCancel={close}
          />
        )}
      </div>

      <label className="field search">
        <span className="visually-hidden">Rechercher un produit</span>
        <input type="search" placeholder="Rechercher par nom, marque ou catégorie" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>

      <div className="panel table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Produit</th>
              <th>Catégorie</th>
              <th className="num">Prix</th>
              <th className="num">Stock</th>
              <th>
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p._id}>
                <td>
                  <div className="table-product">
                    <img src={p.image} alt="" />
                    <span>
                      {p.name}
                      <span className="muted">{p.brand}</span>
                    </span>
                  </div>
                </td>
                <td>{p.category}</td>
                <td className="num">{formatPrice(p.price)}</td>
                <td className={`num ${p.stock === 0 ? 'stock--out' : p.stock <= 3 ? 'stock--low' : ''}`}>{p.stock}</td>
                <td className="actions">
                  <button className="link-button" onClick={() => open(p)} aria-label={`Modifier ${p.name}`}>
                    Modifier
                  </button>
                  <button className="link-button link-button--danger" onClick={() => remove(p)} aria-label={`Supprimer ${p.name}`}>
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <p className="muted empty-row">Aucun produit ne correspond à « {query} ».</p>}
      </div>
    </>
  );
}
