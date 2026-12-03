import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';

// "Add to deck" button + small panel listing the user's decks.
export default function AddToDeck({ sectionId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [decks, setDecks] = useState(null);
  const [newName, setNewName] = useState('');
  const [message, setMessage] = useState('');

  async function toggle() {
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    setOpen(!open);
    setMessage('');
    if (!open) {
      try {
        setDecks((await api.get('/decks')).data);
      } catch (err) {
        setMessage(errorMessage(err));
      }
    }
  }

  async function add(deck) {
    try {
      const res = await api.post(`/decks/${deck._id}/cards`, { sectionId });
      setDecks(decks.map((d) => (d._id === deck._id ? res.data : d)));
      setMessage(`Added to "${deck.name}".`);
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }

  async function createAndAdd(e) {
    e.preventDefault();
    try {
      const deck = (await api.post('/decks', { name: newName })).data;
      const res = await api.post(`/decks/${deck._id}/cards`, { sectionId });
      setDecks([res.data, ...decks]);
      setNewName('');
      setMessage(`Created "${deck.name}" and added this section.`);
    } catch (err) {
      setMessage(errorMessage(err));
    }
  }

  return (
    <div className="mt-6">
      <button className="btn-primary" onClick={toggle} aria-expanded={open}>
        {user ? (open ? 'Close' : 'Add to deck') : 'Log in to add to a deck'}
      </button>
      {open && (
        <div className="card mt-3 max-w-md">
          {!decks ? (
            <p className="text-sm text-slate-500">{message || 'Loading decks…'}</p>
          ) : (
            <>
              {decks.length > 0 && (
                <ul className="divide-y divide-navy-50">
                  {decks.map((d) => {
                    const added = d.sectionIds.includes(sectionId);
                    return (
                      <li key={d._id} className="flex items-center justify-between gap-2 py-2">
                        <span className="truncate text-sm text-navy-900">{d.name}</span>
                        <button className="btn-secondary px-3 py-1" disabled={added} onClick={() => add(d)}>
                          {added ? 'Added ✓' : 'Add'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <form onSubmit={createAndAdd} className="mt-3 flex gap-2">
                <label htmlFor="quick-deck" className="sr-only">New deck name</label>
                <input id="quick-deck" className="input" placeholder="New deck name" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} />
                <button className="btn-secondary shrink-0" disabled={!newName.trim()}>Create</button>
              </form>
              {message && <p className="mt-2 text-sm text-slate-700" role="status">{message}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
