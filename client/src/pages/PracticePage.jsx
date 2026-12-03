import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useTitle } from '../lib/hooks';
import { newLabel, oldLabel } from '../lib/format';
import { EmptyState, ErrorBox, Spinner } from '../components/ui';


export default function PracticePage() {
  useTitle('Practice');
  const { id } = useParams();
  const [deckName, setDeckName] = useState('');
  const [cards, setCards] = useState(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState([]); // { card, correct }
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const start = (all = false) => {
    setError('');
    setCards(null);
    setIndex(0);
    setResults([]);
    setRevealed(false);
    api
      .get(all ? `/decks/${id}` : `/decks/${id}/due`)
      .then((res) => {
        setDeckName(res.data.name);
        setCards(res.data.cards);
      })
      .catch((err) => setError(errorMessage(err)));
  };
  useEffect(() => start(), [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function answer(correct) {
    const card = cards[index];
    setSaving(true);
    try {
      await api.post(`/decks/${id}/review`, { sectionId: card.sectionId, correct });
      setResults([...results, { card, correct }]);
      setIndex(index + 1);
      setRevealed(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (error) return <ErrorBox message={error} onRetry={() => start()} />;
  if (!cards) return <Spinner />;

  const back = <Link to={`/decks/${id}`} className="text-sm text-navy-600 hover:underline">← {deckName || 'Deck'}</Link>;

  if (cards.length === 0) {
    return (
      <div>
        {back}
        <div className="mt-4">
          <EmptyState title="Nothing is due right now">
            <p>Cards come back after 1, 2, 4, 8 or 16 days depending on how well you know them.</p>
            <button className="btn-secondary mt-4" onClick={() => start(true)}>Practise all cards anyway</button>
          </EmptyState>
        </div>
      </div>
    );
  }

  if (index >= cards.length) {
    const got = results.filter((r) => r.correct).length;
    const missed = results.filter((r) => !r.correct);
    return (
      <div className="mx-auto max-w-lg">
        {back}
        <div className="card mt-4 text-center">
          <h1 className="font-serif text-2xl text-navy-900">Session complete</h1>
          <p className="mt-3 text-4xl font-semibold text-navy-800">{got} / {results.length}</p>
          <p className="text-sm text-slate-600">correct</p>
          {missed.length > 0 && (
            <div className="mt-5 text-left">
              <p className="text-sm font-medium text-navy-800">Review these again tomorrow:</p>
              <ul className="mt-2 space-y-1 text-sm">
                {missed.map(({ card }) => (
                  <li key={card.sectionId} className="font-mono">{oldLabel(card.section)} → {newLabel(card.section)}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to={`/decks/${id}`} className="btn-secondary">Back to deck</Link>
            <Link to="/decks" className="btn-primary">All decks</Link>
          </div>
        </div>
      </div>
    );
  }

  const card = cards[index];
  return (
    <div className="mx-auto max-w-lg">
      {back}
      <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
        <span>Card {index + 1} of {cards.length}</span>
        <span>Box {card.box}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-navy-50">
        <div className="h-full bg-accent-500 transition-all" style={{ width: `${(index / cards.length) * 100}%` }} />
      </div>

      <button
        type="button"
        onClick={() => setRevealed(true)}
        disabled={revealed}
        className="card mt-4 flex min-h-[16rem] w-full flex-col items-center justify-center text-center disabled:cursor-default"
        aria-label={revealed ? 'Answer shown' : 'Show answer'}
      >
        <p className="font-mono text-3xl text-navy-900">{card.section.oldSection ? oldLabel(card.section) : 'New offence'}</p>
        <p className="mt-2 text-lg text-slate-700">{card.section.title}</p>
        {revealed ? (
          <div className="mt-5 border-t border-navy-100 pt-5">
            <p className="font-mono text-3xl font-semibold text-accent-600">{newLabel(card.section)}</p>
            <p className="mt-3 text-sm text-slate-700">{card.section.changeNote}</p>
          </div>
        ) : (
          <p className="mt-5 text-sm text-slate-500">What is it now? Tap to reveal.</p>
        )}
      </button>

      {revealed && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button className="btn-danger py-3" onClick={() => answer(false)} disabled={saving}>Missed it</button>
          <button className="btn-primary py-3" onClick={() => answer(true)} disabled={saving}>Got it</button>
        </div>
      )}
    </div>
  );
}
