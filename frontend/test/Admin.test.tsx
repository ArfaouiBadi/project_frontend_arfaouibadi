import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import * as api from '../src/api';
import RequireAuth from '../src/components/RequireAuth';
import AdminProducts from '../src/pages/admin/AdminProducts';
import AdminOrders from '../src/pages/admin/AdminOrders';
import AccountPage from '../src/pages/AccountPage';
import type { AdminOrder } from '../src/types';
import { product, renderPage, user } from './utils';

jest.mock('../src/api', () => ({
  ...jest.requireActual('../src/api'),
  getMe: jest.fn(),
  getProducts: jest.fn(),
  createProduct: jest.fn(),
  deleteProduct: jest.fn(),
  getAdminOrders: jest.fn(),
  getMyOrders: jest.fn(),
}));
const mocked = jest.mocked(api);

const loginRoute = <Route path="/login" element={<p>Page de connexion</p>} />;

function signedInAs(role: 'customer' | 'admin') {
  localStorage.setItem('token', 'jwt');
  mocked.getMe.mockResolvedValue(user({ role }));
}

const order = (overrides: Partial<AdminOrder> = {}): AdminOrder => ({
  _id: '665f1c2e9b1d4a0012abcdef',
  items: [{ product: 'p1', name: 'Laptop Pro', price: 129900, quantity: 1 }],
  total: 129900,
  currency: 'eur',
  status: 'paid',
  createdAt: '2026-12-03T10:00:00Z',
  user: { _id: 'u1', name: 'Alice', email: 'alice@example.com' },
  ...overrides,
});

describe('RequireAuth', () => {
  const guarded = (
    <RequireAuth admin>
      <p>Tableau de bord</p>
    </RequireAuth>
  );

  it('sends guests to the login page', async () => {
    renderPage(guarded, { path: '/admin', route: '/admin', extraRoutes: loginRoute });
    expect(await screen.findByText('Page de connexion')).toBeInTheDocument();
  });

  it('refuses customers', async () => {
    signedInAs('customer');
    renderPage(guarded, { path: '/admin', route: '/admin', extraRoutes: loginRoute });
    expect(await screen.findByText(/réservée aux administrateurs/)).toBeInTheDocument();
    expect(screen.queryByText('Tableau de bord')).not.toBeInTheDocument();
  });

  it('lets admins in', async () => {
    signedInAs('admin');
    renderPage(guarded, { path: '/admin', route: '/admin', extraRoutes: loginRoute });
    expect(await screen.findByText('Tableau de bord')).toBeInTheDocument();
  });

  it('drops an expired session and treats the user as a guest', async () => {
    localStorage.setItem('token', 'expired');
    mocked.getMe.mockRejectedValue(new Error('Session expirée'));
    renderPage(guarded, { path: '/admin', route: '/admin', extraRoutes: loginRoute });
    expect(await screen.findByText('Page de connexion')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
  });
});

describe('AdminProducts', () => {
  beforeEach(() => mocked.getProducts.mockResolvedValue([product()]));

  it('creates a product, converting the price from euros to cents', async () => {
    mocked.createProduct.mockResolvedValue(product({ _id: 'p2', name: 'Souris' }));
    renderPage(<AdminProducts />);

    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter un produit' }));
    const form = screen.getByRole('form', { name: 'Nouveau produit' });
    await userEvent.type(within(form).getByLabelText('Nom'), 'Souris');
    await userEvent.type(within(form).getByLabelText('Catégorie'), 'Accessoires');
    await userEvent.type(within(form).getByLabelText('Prix (€)'), '49,90');
    await userEvent.clear(within(form).getByLabelText('Stock'));
    await userEvent.type(within(form).getByLabelText('Stock'), '12');
    await userEvent.type(within(form).getByLabelText('Photo principale (URL)'), 'https://example.com/souris.webp');
    await userEvent.type(within(form).getByLabelText(/Caractéristiques/), 'Capteur : 4000 DPI');
    await userEvent.click(within(form).getByRole('button', { name: 'Ajouter le produit' }));

    expect(mocked.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Souris',
        category: 'Accessoires',
        price: 4990,
        stock: 12,
        images: ['https://example.com/souris.webp'],
        specs: [{ label: 'Capteur', value: '4000 DPI' }],
      }),
    );
    expect(await screen.findByText(/« Souris » enregistré/)).toBeInTheDocument();
  });

  it('deletes a product after confirmation', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    mocked.deleteProduct.mockResolvedValue({} as never);
    renderPage(<AdminProducts />);

    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer Laptop Pro' }));
    expect(mocked.deleteProduct).toHaveBeenCalledWith('p1');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Supprimer Laptop Pro' })).not.toBeInTheDocument());
  });

  it('keeps the product when the deletion is cancelled', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage(<AdminProducts />);
    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer Laptop Pro' }));
    expect(mocked.deleteProduct).not.toHaveBeenCalled();
  });
});

describe('AdminOrders', () => {
  it('lists orders and filters by status', async () => {
    mocked.getAdminOrders.mockResolvedValue([order(), order({ _id: 'aaaaaaaaaaaa000000000002', user: null, status: 'failed' })]);
    renderPage(<AdminOrders />, { path: '/admin/orders', route: '/admin/orders' });

    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Invité')).toBeInTheDocument();
    expect(mocked.getAdminOrders).toHaveBeenLastCalledWith(undefined);

    await userEvent.click(screen.getByRole('button', { name: 'Payées' }));
    await waitFor(() => expect(mocked.getAdminOrders).toHaveBeenLastCalledWith('paid'));
  });
});

describe('AccountPage', () => {
  it("shows the customer's orders", async () => {
    signedInAs('customer');
    mocked.getMyOrders.mockResolvedValue([order()]);
    renderPage(
      <RequireAuth>
        <AccountPage />
      </RequireAuth>,
      { path: '/account', route: '/account', extraRoutes: loginRoute },
    );

    expect(await screen.findByText('N° 12ABCDEF')).toBeInTheDocument();
    expect(screen.getByText('Payée')).toBeInTheDocument();
    expect(screen.getByText('1 article')).toBeInTheDocument();
  });
});
