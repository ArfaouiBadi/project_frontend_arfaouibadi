import LogoLoop, { type LogoItem } from './reactbits/LogoLoop';

const BRANDS = ['Apple', 'Samsung', 'Dell', 'Lenovo', 'Asus', 'Huawei', 'Beats', 'Oppo', 'Realme', 'Vivo', 'Amazon'];

const logos: LogoItem[] = BRANDS.map((brand) => ({ node: <span className="brand-name">{brand}</span>, title: brand }));

export default function BrandLoop() {
  return (
    <section className="brands" aria-label="Marques disponibles">
      <LogoLoop
        logos={logos}
        speed={45}
        logoHeight={34}
        gap={64}
        pauseOnHover
        fadeOut
        fadeOutColor="#e8ebf0"
        ariaLabel="Marques disponibles"
      />
    </section>
  );
}
