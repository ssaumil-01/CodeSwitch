import { Link } from 'react-router-dom';
import { useTitle } from '../lib/hooks';

export default function NotFoundPage() {
  useTitle('Page not found');
  return (
    <div className="py-16 text-center">
      <p className="font-mono text-5xl text-navy-800">404</p>
      <h1 className="mt-3 font-serif text-2xl text-navy-900">This page has been repealed.</h1>
      <p className="mt-2 text-slate-600">The page you are looking for does not exist.</p>
      <Link to="/" className="btn-primary mt-6">Go to search</Link>
    </div>
  );
}
