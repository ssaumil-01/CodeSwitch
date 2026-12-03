import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useDebounce, useTitle } from '../lib/hooks';
import SectionCard from '../components/SectionCard';
import { EmptyState, ErrorBox, Spinner } from '../components/ui';

const CODES = ['IPC', 'CrPC', 'IEA'];
const CHANGE_TYPES = ['renumbered', 'modified', 'new', 'repealed', 'merged'];

function Chips({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      {['', ...options].map((opt) => (
        <button
          key={opt || 'all'}
          onClick={() => onChange(opt)}
          aria-pressed={value === opt}
          className={`rounded-full px-3 py-1 text-sm capitalize ring-1 transition ${
            value === opt ? 'bg-navy-800 text-white ring-navy-800' : 'bg-white text-navy-800 ring-navy-100 hover:ring-navy-600'
          }`}
        >
          {opt || 'All'}
        </button>
      ))}
    </div>
  );
}

export default function SearchPage() {
  useTitle('Search');
  // Filters live in the URL so the back button and shared links keep them.
  const [params, setParams] = useSearchParams();
  const code = params.get('code') || '';
  const changeType = params.get('changeType') || '';
  const page = Number(params.get('page')) || 1;
  const [input, setInput] = useState(params.get('q') || '');
  const q = useDebounce(input.trim(), 300);

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  // Keep the debounced query in the URL.
  useEffect(() => {
    if ((params.get('q') || '') !== q) setParam('q', q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    const controller = new AbortController(); // cancels stale requests when the user keeps typing
    setLoading(true);
    setError('');
    api
      .get('/sections', { params: { q: q || undefined, code: code || undefined, changeType: changeType || undefined, page, limit: 20 }, signal: controller.signal })
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.name !== 'CanceledError') setError(errorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [q, code, changeType, page, reload]);

  return (
    <div>
      <section className="text-center">
        <h1 className="font-serif text-3xl text-navy-900 sm:text-4xl">Old section in, new section out.</h1>
        <p className="mx-auto mt-2 max-w-xl text-slate-600">
          Look up IPC, CrPC and Evidence Act sections and see their BNS, BNSS and BSA equivalents.
        </p>
        <label htmlFor="search" className="sr-only">Search sections</label>
        <input
          id="search"
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Try "420", "498A", "BNS 103" or "cheating"'
          className="input mx-auto mt-6 block max-w-2xl py-3 text-lg shadow-sm"
          autoFocus
        />
      </section>

      <div className="mx-auto mt-5 flex max-w-2xl flex-col gap-3">
        <Chips label="Code" options={CODES} value={code} onChange={(v) => setParam('code', v)} />
        <Chips label="Change" options={CHANGE_TYPES} value={changeType} onChange={(v) => setParam('changeType', v)} />
      </div>

      <div className="mt-8">
        {error ? (
          <ErrorBox message={error} onRetry={() => setReload((n) => n + 1)} />
        ) : loading && !data ? (
          <Spinner />
        ) : data.results.length === 0 ? (
          <EmptyState title="No sections found">
            Try a different number or keyword, or clear the filters. Only commonly cited sections are included so far.
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm text-slate-500">
              {data.total} result{data.total === 1 ? '' : 's'}
              {loading && ' · updating…'}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.results.map((s) => (
                <SectionCard key={s._id} section={s} />
              ))}
            </div>
            {data.pages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button className="btn-secondary" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>
                  Previous
                </button>
                <span className="text-sm text-slate-600">Page {page} of {data.pages}</span>
                <button className="btn-secondary" disabled={page >= data.pages} onClick={() => setParam('page', String(page + 1))}>
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
