export default function StockNote({ stock }: { stock: number }) {
  if (stock === 0) return <p className="stock stock--out">Indisponible pour le moment</p>;
  if (stock <= 3) return <p className="stock stock--low">Plus que {stock} en stock</p>;
  return <p className="stock">En stock</p>;
}
