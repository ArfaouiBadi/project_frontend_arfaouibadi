import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../format';

export default function CartPage() {
  const { cart, total, update, remove } = useCart();

  if (!cart?.items.length) {
    return (
      <section>
        <h1>Panier</h1>
        <p>Votre panier est vide.</p>
        <Link to="/">Voir le catalogue</Link>
      </section>
    );
  }

  return (
    <section>
      <h1>Panier</h1>
      <table className="cart">
        <thead>
          <tr>
            <th>Produit</th>
            <th>Prix</th>
            <th>Quantité</th>
            <th>Sous-total</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {cart.items.map(({ product, quantity }) => (
            <tr key={product._id}>
              <td>{product.name}</td>
              <td>{formatPrice(product.price)}</td>
              <td>
                <div className="qty">
                  <button
                    aria-label={`Diminuer la quantité de ${product.name}`}
                    onClick={() => update(product._id, quantity - 1)}
                    disabled={quantity <= 1}
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    aria-label={`Augmenter la quantité de ${product.name}`}
                    onClick={() => update(product._id, quantity + 1)}
                    disabled={quantity >= product.stock}
                  >
                    +
                  </button>
                </div>
              </td>
              <td>{formatPrice(product.price * quantity)}</td>
              <td>
                <button className="link" onClick={() => remove(product._id)}>
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="summary">
        <p>
          Total : <strong data-testid="cart-total">{formatPrice(total)}</strong>
        </p>
        <Link className="button" to="/checkout">
          Passer au paiement
        </Link>
      </div>
    </section>
  );
}
