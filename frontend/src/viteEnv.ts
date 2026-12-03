// Only file that reads import.meta.env, so Jest can swap it for test/viteEnvMock.ts
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';
export const STRIPE_PUBLISHABLE_KEY: string = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ?? '';
