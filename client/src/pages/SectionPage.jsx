import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useTitle } from '../lib/hooks';
import { newLabel, oldLabel } from '../lib/format';
import { ChangeTag, ErrorBox, Spinner, VerifiedBadge } from '../components/ui';
import AddToDeck from '../components/AddToDeck';

export default function SectionPage() {
  const { id } = useParams();
  const [section, setSection] = useState(null);
  const [error, setError] = useState('');
  useTitle(section ? `${oldLabel(section)} → ${newLabel(section)}` : 'Section');

  useEffect(() => {
    setSection(null);
    setError('');
    api
      .get(`/sections/${id}`)
      .then((res) => setSection(res.data))
      .catch((err) => setError(err.response?.status === 404 ? 'This section does not exist.' : errorMessage(err)));
  }, [id]);

  if (error) return <ErrorBox message={error} />;
  if (!section) return <Spinner />;

  return (
    <article>
      <Link to="/" className="text-sm text-navy-600 hover:underline">← Back to search</Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ChangeTag type={section.changeType} />
        <VerifiedBadge verified={section.verified} />
      </div>
      <h1 className="mt-2 font-serif text-3xl text-navy-900">{section.title}</h1>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Old law</p>
          <p className="mt-1 font-mono text-2xl text-navy-900">{oldLabel(section)}</p>
          <p className="mt-3 text-slate-700">{section.oldSummary}</p>
        </div>
        <div className="card border-navy-600">
          <p className="text-xs font-medium uppercase tracking-wide text-accent-600">New law</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-navy-900">{newLabel(section)}</p>
          <p className="mt-3 text-slate-700">{section.newSummary}</p>
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-navy-50 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-navy-700">What changed</p>
        <p className="mt-1 text-navy-900">{section.changeNote}</p>
      </div>

      {!section.verified && (
        <p className="mt-4 text-sm text-amber-800">
          This mapping has not yet been checked against the official Gazette text. Confirm it before relying on it.
        </p>
      )}
      <AddToDeck sectionId={section._id} />
      {section.source && <p className="mt-2 text-xs text-slate-500">Source: {section.source}</p>}
    </article>
  );
}
