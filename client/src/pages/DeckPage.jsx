import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useTitle } from '../lib/hooks';
import { newLabel, oldLabel } from '../lib/format';
import { ChangeTag, EmptyState, ErrorBox, Spinner } from '../components/ui';

export default function DeckPage() {
  const { id } = useParams();
  const [deck, setDeck] = useState(null);
  const [error, setError] = useState('');
  useTitle(deck?.name || 'Deck');

  const load = () => {
    setError('');
    api.get(`/decks/${id}`).then((res) => setDeck(res.data)).catch((err) => setError(errorMessage(err)));
  };
  useEffect(load, [id]);

  async function removeCard(sectionId) {
    try {
      await api.delete(`/decks/${id}/cards/${sectionId}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!deck) return <Spinner />;

  return (
    <div>
      <Link to="/decks" className="text-sm text-navy-600 hover:underline">← All decks</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-navy-900">{deck.name}</h1>
          <p className="text-sm text-slate-600">{deck.cardCount} cards · {deck.dueCount} due now</p>
        </div>
        {deck.cardCount > 0 && <Link to={`/decks/${id}/practice`} className="btn-primary">Practise{deck.dueCount ? ` (${deck.dueCount} due)` : ''}</Link>}
      </div>

      <div className="mt-6">
        {deck.cards.length === 0 ? (
          <EmptyState title="This deck is empty">
            <Link to="/" className="font-medium text-navy-600 hover:underline">Search for sections</Link> and use <strong>Add to deck</strong>.
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {deck.cards.map((c) => (
              <li key={c.sectionId} className="card flex items-center justify-between gap-3">
                <Link to={`/sections/${c.sectionId}`} className="min-w-0 hover:underline">
                  <span className="font-mono text-navy-900">{oldLabel(c.section)} → {newLabel(c.section)}</span>
                  <span className="block truncate text-sm text-slate-600">{c.section.title}</span>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="hidden sm:inline"><ChangeTag type={c.section.changeType} /></span>
                  <span className="text-xs text-slate-500" title="Leitner box">Box {c.box}</span>
                  <button className="btn-danger px-3 py-1" onClick={() => removeCard(c.sectionId)} aria-label={`Remove ${oldLabel(c.section)}`}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
