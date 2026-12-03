import { AxiosError, type AxiosResponse } from 'axios';
import * as api from '../src/api';

afterEach(() => jest.restoreAllMocks());

const ok = (data: unknown) => Promise.resolve({ data } as AxiosResponse);

describe('api', () => {
  it('uses the configured base URL', () => {
    expect(api.http.defaults.baseURL).toBe('http://api.test/api');
  });

  it('getProducts returns the response body', async () => {
    const get = jest.spyOn(api.http, 'get').mockReturnValue(ok([{ _id: 'p1' }]));
    await expect(api.getProducts()).resolves.toEqual([{ _id: 'p1' }]);
    expect(get).toHaveBeenCalledWith('/products');
  });

  it('addToCart posts the product and quantity', async () => {
    const post = jest.spyOn(api.http, 'post').mockReturnValue(ok({ _id: 'c1', items: [] }));
    await api.addToCart('c1', 'p1', 2);
    expect(post).toHaveBeenCalledWith('/cart/c1/items', { productId: 'p1', quantity: 2 });
  });

  it('updateCartItem and removeCartItem hit the item URL', async () => {
    const patch = jest.spyOn(api.http, 'patch').mockReturnValue(ok({}));
    const del = jest.spyOn(api.http, 'delete').mockReturnValue(ok({}));
    await api.updateCartItem('c1', 'p1', 3);
    await api.removeCartItem('c1', 'p1');
    expect(patch).toHaveBeenCalledWith('/cart/c1/items/p1', { quantity: 3 });
    expect(del).toHaveBeenCalledWith('/cart/c1/items/p1');
  });

  it('createCheckout sends the cart id', async () => {
    const post = jest.spyOn(api.http, 'post').mockReturnValue(ok({ orderId: 'o1', clientSecret: 's' }));
    await expect(api.createCheckout('c1')).resolves.toEqual({ orderId: 'o1', clientSecret: 's' });
    expect(post).toHaveBeenCalledWith('/checkout', { cartId: 'c1' });
  });
});

describe('errorMessage', () => {
  it('prefers the API error message', () => {
    const err = new AxiosError('Request failed with status code 404', 'ERR_BAD_REQUEST', undefined, undefined, {
      data: { error: 'Cart not found' },
      status: 404,
    } as AxiosResponse);
    expect(api.errorMessage(err)).toBe('Cart not found');
  });

  it('falls back to the axios message (e.g. network error)', () => {
    expect(api.errorMessage(new AxiosError('Network Error'))).toBe('Network Error');
  });

  it('handles non-axios errors', () => {
    expect(api.errorMessage(new Error('boom'))).toBe('boom');
    expect(api.errorMessage('weird')).toBe('Erreur inattendue');
  });
});
