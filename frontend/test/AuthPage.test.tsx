import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import * as api from '../src/api';
import AuthPage from '../src/pages/AuthPage';
import { renderPage, user } from './utils';

jest.mock('../src/api', () => ({
  ...jest.requireActual('../src/api'),
  login: jest.fn(),
  register: jest.fn(),
}));
const mocked = jest.mocked(api);

const destinations = (
  <>
    <Route path="/account" element={<p>Page compte</p>} />
    <Route path="/admin" element={<p>Page admin</p>} />
  </>
);

async function fill(fields: Record<string, string>) {
  for (const [label, value] of Object.entries(fields)) await userEvent.type(screen.getByLabelText(label), value);
}

describe('AuthPage', () => {
  it('logs a customer in, stores the token and opens the account page', async () => {
    mocked.login.mockResolvedValue({ token: 'jwt-123', user: user() });
    renderPage(<AuthPage mode="login" />, { path: '/login', route: '/login', extraRoutes: destinations });

    await fill({ 'E-mail': 'alice@example.com', 'Mot de passe': 'motdepasse123' });
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(await screen.findByText('Page compte')).toBeInTheDocument();
    expect(mocked.login).toHaveBeenCalledWith('alice@example.com', 'motdepasse123');
    expect(localStorage.getItem('token')).toBe('jwt-123');
    expect(api.http.defaults.headers.common.Authorization).toBe('Bearer jwt-123');
  });

  it('sends an admin to the dashboard', async () => {
    mocked.login.mockResolvedValue({ token: 't', user: user({ role: 'admin' }) });
    renderPage(<AuthPage mode="login" />, { path: '/login', route: '/login', extraRoutes: destinations });

    await fill({ 'E-mail': 'admin@example.com', 'Mot de passe': 'motdepasse123' });
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByText('Page admin')).toBeInTheDocument();
  });

  it('shows the API error and stays on the form', async () => {
    mocked.login.mockRejectedValue(new Error('E-mail ou mot de passe incorrect'));
    renderPage(<AuthPage mode="login" />, { path: '/login', route: '/login', extraRoutes: destinations });

    await fill({ 'E-mail': 'alice@example.com', 'Mot de passe': 'mauvais-mdp' });
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou mot de passe incorrect');
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('creates an account', async () => {
    mocked.register.mockResolvedValue({ token: 't', user: user() });
    renderPage(<AuthPage mode="register" />, { path: '/register', route: '/register', extraRoutes: destinations });

    await fill({ Nom: 'Alice', 'E-mail': 'alice@example.com', 'Mot de passe': 'motdepasse123' });
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(await screen.findByText('Page compte')).toBeInTheDocument();
    expect(mocked.register).toHaveBeenCalledWith('Alice', 'alice@example.com', 'motdepasse123');
  });
});
