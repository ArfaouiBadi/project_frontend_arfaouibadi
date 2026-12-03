import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// react-router needs these, and jsdom does not provide them
Object.assign(globalThis, { TextEncoder, TextDecoder });

// Browser APIs used by the React Bits components that jsdom lacks.
// matchMedia matches nothing, so animations stay off in tests (see canAnimate in lib/motion.ts).
class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
Object.assign(globalThis, { IntersectionObserver: ObserverStub, ResizeObserver: ObserverStub });
Element.prototype.scrollIntoView = () => {};
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

afterEach(() => localStorage.clear());
