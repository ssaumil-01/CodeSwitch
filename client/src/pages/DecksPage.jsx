import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useTitle } from '../lib/hooks';
import { EmptyState, ErrorBox, Spinner } from '../components/ui';

function DeckRow({ deck, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(deck.name);
  const [error, setError] = useState('');

  async function save(e) {
    e.preventDefault();
    try {
      await onRename(deck._id, name);
      setEditing(false);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <li className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {editing ? (
        <form onSubmit={save} className="flex flex-1 flex-wrap gap-2">
          <label htmlFor={`rename-${deck._id}`} className="sr-only">Deck name</label>
          <input id={`rename-${deck._id}`} className="input flex-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
          <button className="btn-primary">Save</button>
          <button type="button" className="btn-secondary" onClick={() => { setEditing(false); setName(deck.name); setError(''); }}>Cancel</button>
          {error && <p className="w-full text-sm text-red-700">{error}</p>}
        </form>
      ) : (
        <div className="min-w-0">
          <Link to={`/decks/${deck._id}`} className="font-medium text-navy-900 hover:underline">{deck.name}</Link>
          <p className="text-sm text-slate-600">
            {deck.cardCount} card{deck.cardCount === 1 ? '' : 's'} ·{' '}
            <span className={deck.dueCount ? 'font-medium text-accent-600' : ''}>{deck.dueCount} due</span>
          </p>
        </div>
      )}
      {!editing && (
        <div className="flex flex-wrap gap-2">
          {deck.dueCount > 0 && <Link to={`/decks/${deck._id}/practice`} className="btn-primary">Practise</Link>}
          <button className="btn-secondary" onClick={() => setEditing(true)}>Rename</button>
          <button className="btn-danger" onClick={() => onDelete(deck)}>Delete</button>
        </div>
      )}
    </li>
  );
}

export default function DecksPage() {
  useTitle('My decks');
  const [decks, setDecks] = useState(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [createError, setCreateError] = useState('');

  const load = () => {
    setError('');
    api.get('/decks').then((res) => setDecks(res.data)).catch((err) => setError(errorMessage(err)));
  };
  useEffect(load, []);

  async function create(e) {
    e.preventDefault();
    setCreateError('');
    try {
      const res = await api.post('/decks', { name });
      setDecks([res.data, ...decks]);
      setName('');
    } catch (err) {
      setCreateError(errorMessage(err));
    }
  }

  async function rename(id, newName) {
    const res = await api.patch(`/decks/${id}`, { name: newName });
    setDecks(decks.map((d) => (d._id === id ? res.data : d)));
  }

  async function remove(deck) {
    if (!window.confirm(`Delete "${deck.name}" and its ${deck.cardCount} cards? This cannot be undone.`)) return;
    try {
      await api.delete(`/decks/${deck._id}`);
      setDecks(decks.filter((d) => d._id !== deck._id));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div>
      <h1 className="font-serif text-3xl text-navy-900">My decks</h1>
      <p className="mt-2 text-slate-600">Group sections into decks and drill them with spaced repetition.</p>

      <form onSubmit={create} className="mt-6 flex flex-wrap gap-2">
        <label htmlFor="new-deck" className="sr-only">New deck name</label>
        <input id="new-deck" className="input flex-1" placeholder="New deck name, e.g. Offences against the body" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <button className="btn-primary" disabled={!name.trim()}>Create deck</button>
        {createError && <p className="w-full text-sm text-red-700">{createError}</p>}
      </form>

      <div className="mt-6">
        {error ? (
          <ErrorBox message={error} onRetry={load} />
        ) : !decks ? (
          <Spinner />
        ) : decks.length === 0 ? (
          <EmptyState title="No decks yet">
            Create a deck above, then use <strong>Add to deck</strong> on any section page.
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {decks.map((d) => <DeckRow key={d._id} deck={d} onRename={rename} onDelete={remove} />)}
          </ul>
        )}
      </div>
    </div>
  );
}
