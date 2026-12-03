// One component for both /login and /register — the forms differ only by the name field.
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/api';
import { useTitle } from '../lib/hooks';

function validate({ name, email, password }, isRegister) {
  const errors = {};
  if (isRegister && !name.trim()) errors.name = 'Name is required';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address';
  if (isRegister && password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (!isRegister && !password) errors.password = 'Password is required';
  return errors;
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  useTitle(isRegister ? 'Create account' : 'Log in');
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/decks';

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(form, isRegister);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      // Show server validation messages next to their fields when possible.
      const details = err.response?.data?.details;
      if (details) setErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      else setFormError(errorMessage(err));
      setSubmitting(false);
    }
  }

  const field = (name, label, type, autoComplete) => (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-navy-800">{label}</label>
      <input
        id={name}
        type={type}
        value={form[name]}
        onChange={update(name)}
        autoComplete={autoComplete}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className={`input mt-1 ${errors[name] ? 'border-red-400' : ''}`}
      />
      {errors[name] && <p id={`${name}-error`} className="mt-1 text-sm text-red-700">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="font-serif text-3xl text-navy-900">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
      <p className="mt-2 text-slate-600">
        {location.state?.from ? 'Please log in to continue.' : 'Save sections into decks and practise them.'}
      </p>
      <form onSubmit={handleSubmit} noValidate className="card mt-6 space-y-4">
        {formError && <p className="rounded bg-red-50 p-3 text-sm text-red-800" role="alert">{formError}</p>}
        {isRegister && field('name', 'Name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', isRegister ? 'new-password' : 'current-password')}
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        {isRegister ? 'Already have an account? ' : 'New here? '}
        <Link to={isRegister ? '/login' : '/register'} state={location.state} className="font-medium text-navy-600 hover:underline">
          {isRegister ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </div>
  );
}
