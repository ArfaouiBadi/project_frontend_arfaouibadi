import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../src/api';
import ProductPage from '../src/pages/ProductPage';
import { cart, product, renderPage } from './utils';

jest.mock('../src/api', () => ({
  ...jest.requireActual('../src/api'),
  getProduct: jest.fn(),
  createCart: jest.fn(),
  addToCart: jest.fn(),
}));
const mocked = jest.mocked(api);

const renderProduct = () => renderPage(<ProductPage />, { path: '/products/:id', route: '/products/p1' });

describe('ProductPage', () => {
  it('shows the product, its price and its specs', async () => {
    mocked.getProduct.mockResolvedValue(product());
    renderProduct();

    expect(await screen.findByRole('heading', { name: 'Laptop Pro', level: 1 })).toBeInTheDocument();
    expect(mocked.getProduct).toHaveBeenCalledWith('p1');
    expect(screen.getByText(/1\s299,00\s€/)).toBeInTheDocument();
    expect(screen.getByText('Mémoire')).toBeInTheDocument();
    expect(screen.getByText('16 Go')).toBeInTheDocument();
  });

  it('switches the main photo from the thumbnails', async () => {
    mocked.getProduct.mockResolvedValue(product({ images: ['front.webp', 'side.webp'] }));
    renderProduct();

    await userEvent.click(await screen.findByRole('button', { name: 'Photo 2 sur 2' }));
    expect(screen.getByRole('img', { name: 'Laptop Pro' })).toHaveAttribute('src', 'side.webp');
    expect(screen.getByRole('button', { name: 'Photo 2 sur 2' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('adds the product to the cart', async () => {
    mocked.getProduct.mockResolvedValue(product());
    mocked.createCart.mockResolvedValue(cart());
    mocked.addToCart.mockResolvedValue(cart([{ product: product(), quantity: 1 }]));
    renderProduct();

    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter au panier' }));
    expect(mocked.addToCart).toHaveBeenCalledWith('cart1', 'p1', 1);
  });

  it('shows the stock state and disables buying when sold out', async () => {
    mocked.getProduct.mockResolvedValue(product({ stock: 0 }));
    renderProduct();
    expect(await screen.findByRole('button', { name: 'Rupture de stock' })).toBeDisabled();
    expect(screen.getByText('Indisponible pour le moment')).toBeInTheDocument();
  });

  it('shows an error for an unknown product', async () => {
    mocked.getProduct.mockRejectedValue(new Error('Product not found'));
    renderProduct();
    expect(await screen.findByRole('alert')).toHaveTextContent('Product not found');
  });
});
