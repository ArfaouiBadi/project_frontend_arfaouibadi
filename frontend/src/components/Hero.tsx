import { useRef } from 'react';
import LightRays from './reactbits/LightRays';
import Magnet from './reactbits/Magnet';
import SplitText from './reactbits/SplitText';
import { canAnimate, gsap, useGSAP } from '../lib/motion';

const HERO_IMAGE = 'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/1.webp';

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!canAnimate()) return;
      // Product rises into the light while the headline types in, then keeps floating
      gsap
        .timeline({ delay: 0.15 })
        .from('.hero__product img', { y: 90, scale: 0.9, opacity: 0, filter: 'blur(14px)', duration: 1.4, ease: 'expo.out' })
        .from('.hero__plinth', { scaleX: 0.3, opacity: 0, duration: 1.2, ease: 'expo.out' }, '<0.1')
        .from(['.hero__lede', '.hero__actions'], { y: 24, opacity: 0, stagger: 0.12, duration: 0.8, ease: 'power3.out' }, '<0.5')
        .to('.hero__product img', { y: -14, duration: 3.2, ease: 'sine.inOut', repeat: -1, yoyo: true });

      // Light parallax: the product follows the pointer a little
      const rotY = gsap.quickTo('.hero__product', 'rotationY', { duration: 0.8, ease: 'power3' });
      const rotX = gsap.quickTo('.hero__product', 'rotationX', { duration: 0.8, ease: 'power3' });
      const onMove = (e: PointerEvent) => {
        const { left, top, width, height } = root.current!.getBoundingClientRect();
        rotY(((e.clientX - left) / width - 0.5) * 14);
        rotX(-((e.clientY - top) / height - 0.5) * 10);
      };
      root.current!.addEventListener('pointermove', onMove);
      return () => root.current?.removeEventListener('pointermove', onMove);
    },
    { scope: root },
  );

  return (
    <section className="hero" ref={root}>
      <LightRays
        className="hero__rays"
        raysOrigin="top-center"
        raysColor="#c7d0ff"
        raysSpeed={0.5}
        lightSpread={0.85}
        rayLength={1.8}
        followMouse
        mouseInfluence={0.06}
        noiseAmount={0.05}
        distortion={0.04}
      />
      <div className="hero__inner">
        <div className="hero__copy">
          <SplitText
            tag="h1"
            text="Le bon matériel, sans détour."
            className="hero__title"
            splitType="chars"
            delay={26}
            duration={1}
            effect="rise"
            trigger="load"
            textAlign="left"
            mask
          />
          <p className="hero__lede">
            Ordinateurs, smartphones, tablettes et audio des marques que vous connaissez. Paiement sécurisé par Stripe et
            suivi de commande en direct.
          </p>
          <div className="hero__actions">
            <Magnet padding={70} magnetStrength={3}>
              <a href="#catalogue" className="button button--light">
                Voir le catalogue
              </a>
            </Magnet>
          </div>
        </div>
        <figure className="hero__product">
          <img src={HERO_IMAGE} alt="MacBook Pro 14 pouces gris sidéral" fetchPriority="high" />
          <span className="hero__plinth" aria-hidden="true" />
        </figure>
      </div>
    </section>
  );
}
