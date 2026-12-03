import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(Flip, useGSAP);

export { gsap, Flip, useGSAP };

// False when the user asked for reduced motion (and in tests, where matchMedia matches nothing)
export const canAnimate = () => window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ?? false;

// Flies a copy of the product photo into the cart button of the header
export function flyToCart(img: HTMLImageElement | null) {
  const target = document.getElementById('cart-button');
  if (!img || !target || !canAnimate()) return;
  const from = img.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width) return;

  const clone = img.cloneNode() as HTMLImageElement;
  clone.removeAttribute('id');
  clone.alt = '';
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: '0',
    objectFit: 'contain',
    zIndex: '1000',
    pointerEvents: 'none',
  });
  document.body.appendChild(clone);

  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  // Different eases on x and y draw a curve instead of a straight line
  gsap
    .timeline({
      onComplete: () => {
        clone.remove();
        // The cart counter bounces when the photo lands in it
        gsap.fromTo(
          target.querySelector('.cart-link__count'),
          { scale: 1.8 },
          { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.35)' },
        );
      },
    })
    .to(clone, { x, duration: 0.75, ease: 'power1.inOut' }, 0)
    .to(clone, { y, duration: 0.75, ease: 'back.in(1.6)' }, 0)
    .to(clone, { scale: 0.1, rotation: 14, duration: 0.75, ease: 'power2.in' }, 0)
    .to(clone, { opacity: 0, duration: 0.15 }, 0.6);
}
