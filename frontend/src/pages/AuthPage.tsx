import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isLogin = mode === 'login';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    setSubmitting(true);
    setError(null);
    try {
      const user = isLogin ? await login(email, password) : await register(String(form.get('name')), email, password);
      navigate(from ?? (user.role === 'admin' ? '/admin' : '/account'), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <section className="container auth">
      <div className="auth__card">
        <h1>{isLogin ? 'Connexion' : 'Créer un compte'}</h1>
        <p className="muted">
          {isLogin
            ? 'Retrouvez vos commandes et payez plus vite.'
            : 'Un compte garde l’historique de vos commandes. Vous pouvez aussi commander sans compte.'}
        </p>
        <form onSubmit={handleSubmit} className="form">
          {!isLogin && (
            <label className="field">
              <span>Nom</span>
              <input name="name" autoComplete="name" required maxLength={80} />
            </label>
          )}
          <label className="field">
            <span>E-mail</span>
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label className="field">
            <span>Mot de passe</span>
            <input
              name="password"
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              required
              minLength={isLogin ? undefined : 8}
              aria-describedby={isLogin ? undefined : 'password-hint'}
            />
          </label>
          {!isLogin && (
            <small id="password-hint" className="muted field-hint">
              8 caractères minimum
            </small>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button type="submit" className="button button--large" disabled={submitting}>
            {submitting ? 'Un instant…' : isLogin ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>
        <p className="auth__switch">
          {isLogin ? (
            <>
              Pas encore de compte ? <Link to="/register" state={{ from }}>Créer un compte</Link>
            </>
          ) : (
            <>
              Déjà un compte ? <Link to="/login" state={{ from }}>Se connecter</Link>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
