import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../src/api';
import ProductsPage from '../src/pages/ProductsPage';
import { cart, product, renderPage } from './utils';

jest.mock('../src/api', () => ({
  ...jest.requireActual('../src/api'),
  getProducts: jest.fn(),
  createCart: jest.fn(),
  addToCart: jest.fn(),
}));
const mocked = jest.mocked(api);

describe('ProductsPage', () => {
  it('shows a loader, then the products', async () => {
    mocked.getProducts.mockResolvedValue([product()]);
    renderPage(<ProductsPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Chargement');
    expect(await screen.findByRole('heading', { name: 'Laptop Pro' })).toBeInTheDocument();
    expect(screen.getByText(/1\s299,00\s€/)).toBeInTheDocument();
  });

  it('disables the button for out-of-stock products', async () => {
    mocked.getProducts.mockResolvedValue([product({ stock: 0 })]);
    renderPage(<ProductsPage />);
    expect(await screen.findByRole('button', { name: 'Rupture de stock' })).toBeDisabled();
  });

  it('creates a cart on the first add and stores its id', async () => {
    mocked.getProducts.mockResolvedValue([product()]);
    mocked.createCart.mockResolvedValue(cart());
    mocked.addToCart.mockResolvedValue(cart([{ product: product(), quantity: 1 }]));
    renderPage(<ProductsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter au panier' }));

    expect(mocked.addToCart).toHaveBeenCalledWith('cart1', 'p1', 1);
    expect(localStorage.getItem('cartId')).toBe('cart1');
  });

  it('creates only one cart when two products are added quickly', async () => {
    mocked.getProducts.mockResolvedValue([product(), product({ _id: 'p2', name: 'Mouse' })]);
    mocked.createCart.mockResolvedValue(cart());
    mocked.addToCart.mockResolvedValue(cart());
    renderPage(<ProductsPage />);

    const [first, second] = await screen.findAllByRole('button', { name: 'Ajouter au panier' });
    first.click();
    second.click();

    await waitFor(() => expect(mocked.addToCart).toHaveBeenCalledTimes(2));
    expect(mocked.createCart).toHaveBeenCalledTimes(1);
    expect(mocked.addToCart).toHaveBeenCalledWith('cart1', 'p1', 1);
    expect(mocked.addToCart).toHaveBeenCalledWith('cart1', 'p2', 1);
  });

  it('shows an error when the API is unreachable', async () => {
    mocked.getProducts.mockRejectedValue(new Error('Network Error'));
    renderPage(<ProductsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Network Error');
  });

  it('shows an empty state', async () => {
    mocked.getProducts.mockResolvedValue([]);
    renderPage(<ProductsPage />);
    expect(await screen.findByText(/Aucun produit/)).toBeInTheDocument();
  });
});
