import Hero from '../components/Hero';
import BrandLoop from '../components/BrandLoop';
import ProductsPage from './ProductsPage';

export default function HomePage() {
  return (
    <>
      <Hero />
      <BrandLoop />
      <div className="container">
        <ProductsPage />
      </div>
    </>
  );
}
