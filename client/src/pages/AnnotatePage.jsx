import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useTitle } from '../lib/hooks';
import { newLabel } from '../lib/format';
import { ErrorBox, VerifiedBadge } from '../components/ui';

const MAX = 20000;

// A made-up judgment paragraph (fictional names) that uses many real-world citation styles.
const SAMPLE = `1. The prosecution case, in brief, is that on the night of 14.08.2019 the deceased Ramesh Kumar was attacked near his house by the appellants. FIR No. 212/2019 was registered at P.S. Civil Lines u/s 302/34 IPC, and appellant No. 2 was additionally charged under Section 201 IPC for concealing the weapon.

2. The trial court convicted the appellants under Sections 302 and 34 of the Indian Penal Code and sentenced them to imprisonment for life with a fine of Rs. 10,000 each. The co-accused Suresh was acquitted of the charge under S. 307 I.P.C.

3. Learned counsel for the appellants contends that the dying declaration relied on under Section 32 of the Evidence Act is unreliable, that the recovery under Section 27 of the Evidence Act was planted, and that the call records were admitted without the certificate required by Section 65B IEA. He also points out that a complaint alleging offences u/s 498A and 406 IPC was pending between the families, and that appellant No. 1 had been granted bail under Section 438 Cr.P.C.

4. Having considered paragraph 12 of the impugned judgment, we find that the charge under Section 120B IPC is not made out on the facts.`;

const canHover = () => window.matchMedia('(hover: hover)').matches;

export default function AnnotatePage() {
  useTitle('Annotator');
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null); // { index, top, left } of the open popover
  const [copied, setCopied] = useState('');

  // Close the popover when the page scrolls (it is positioned relative to the window).
  useEffect(() => {
    if (!active) return undefined;
    const close = () => setActive(null);
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, [active]);

  async function handleAnnotate(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setActive(null);
    try {
      const res = await api.post('/annotate', { text });
      setResult(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function openPopover(index, el) {
    const rect = el.getBoundingClientRect();
    const width = Math.min(288, window.innerWidth - 16);
    setActive({ index, top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)), width });
  }

  function handleRefClick(seg, index, el) {
    // Mouse users already saw the popover on hover, so a click goes straight to the details.
    if (canHover() && seg.match) navigate(`/sections/${seg.match._id}`);
    else openPopover(index, el);
  }

  async function copyConverted() {
    try {
      await navigator.clipboard.writeText(result.converted);
      setCopied('Copied!');
    } catch {
      setCopied('Copy failed. Your browser blocked clipboard access.');
    }
    setTimeout(() => setCopied(''), 2500);
  }

  const activeSeg = active && result?.segments[active.index];

  return (
    <div>
      <h1 className="font-serif text-3xl text-navy-900">Judgment annotator</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Paste a paragraph from a judgment, FIR or your notes. Every old IPC, CrPC or Evidence Act reference is highlighted with its new
        equivalent.
      </p>

      <form onSubmit={handleAnnotate} className="mt-6">
        <label htmlFor="text" className="sr-only">Text to annotate</label>
        <textarea
          id="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          maxLength={MAX}
          placeholder="e.g. The accused was charged u/s 302/34 IPC…"
          className="input font-serif leading-relaxed"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="submit" className="btn-primary" disabled={loading || !text.trim()}>
            {loading ? 'Annotating…' : 'Annotate'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setText(SAMPLE)}>
            Try a sample
          </button>
          {text && (
            <button type="button" className="btn text-slate-600 hover:text-navy-800" onClick={() => { setText(''); setResult(null); }}>
              Clear
            </button>
          )}
          <span className="ml-auto text-xs text-slate-500">{text.length.toLocaleString()} / {MAX.toLocaleString()}</span>
        </div>
      </form>

      {error && <div className="mt-6"><ErrorBox message={error} /></div>}

      {result && (
        <section className="mt-8" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              {result.stats.refs === 0
                ? 'No old-law section references found.'
                : `Found ${result.stats.refs} reference${result.stats.refs === 1 ? '' : 's'} · ${result.stats.matched} mapped`}
            </p>
            {result.stats.refs > 0 && (
              <div className="flex items-center gap-2">
                {copied && <span className="text-xs text-slate-600" role="status">{copied}</span>}
                <button className="btn-secondary" onClick={copyConverted}>Copy converted text</button>
              </div>
            )}
          </div>

          <div className="card mt-3 whitespace-pre-wrap font-serif text-[17px] leading-loose text-slate-800">
            {result.segments.map((seg, i) =>
              seg.type === 'text' ? (
                <span key={i}>{seg.value}</span>
              ) : (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => handleRefClick(seg, i, e.currentTarget)}
                  onMouseEnter={(e) => canHover() && openPopover(i, e.currentTarget)}
                  onMouseLeave={() => canHover() && setActive(null)}
                  onFocus={(e) => openPopover(i, e.currentTarget)}
                  onBlur={() => setActive(null)}
                  className={`rounded px-0.5 text-left underline decoration-2 underline-offset-4 ${
                    seg.match
                      ? 'bg-accent-100 text-navy-900 decoration-accent-500'
                      : 'bg-slate-100 text-slate-700 decoration-dotted decoration-slate-400'
                  }`}
                >
                  {seg.value}
                </button>
              ),
            )}
          </div>

          <p className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-accent-100 align-middle ring-1 ring-accent-500" />Mapped</span>
            <span><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-slate-100 align-middle ring-1 ring-slate-400" />No mapping found</span>
            <span>Hover or tap a highlight to see the new section.</span>
          </p>
        </section>
      )}

      {activeSeg && (
        <div
          role="tooltip"
          className="fixed z-20 rounded-lg border border-navy-100 bg-white p-3 text-sm shadow-lg"
          style={{ top: active.top, left: active.left, width: active.width }}
          onMouseDown={(e) => e.preventDefault() /* keep focus so the link inside stays clickable */}
        >
          <p className="font-mono text-xs text-slate-500">{activeSeg.oldCode} {activeSeg.oldSection}</p>
          {activeSeg.match ? (
            <>
              <p className="mt-0.5 font-mono text-base font-semibold text-navy-900">→ {newLabel(activeSeg.match)}</p>
              <p className="mt-1 text-slate-700">{activeSeg.match.title}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <VerifiedBadge verified={activeSeg.match.verified} />
                <Link to={`/sections/${activeSeg.match._id}`} className="font-medium text-navy-600 hover:underline">
                  Open details →
                </Link>
              </div>
            </>
          ) : (
            <p className="mt-1 text-slate-700">No mapping found. This section is not in the CodeSwitch table yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
