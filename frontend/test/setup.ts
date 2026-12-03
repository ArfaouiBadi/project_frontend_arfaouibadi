import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// react-router needs these, and jsdom does not provide them
Object.assign(globalThis, { TextEncoder, TextDecoder });

afterEach(() => localStorage.clear());
