import { Link } from 'react-router-dom';
import { useTitle } from '../lib/hooks';
import { DISCLAIMER } from '../components/Layout';

const ACTS = [
  ['Indian Penal Code, 1860 (IPC)', 'Bharatiya Nyaya Sanhita, 2023 (BNS)'],
  ['Code of Criminal Procedure, 1973 (CrPC)', 'Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)'],
  ['Indian Evidence Act, 1872 (IEA)', 'Bharatiya Sakshya Adhiniyam, 2023 (BSA)'],
];

export default function AboutPage() {
  useTitle('About');
  return (
    <article className="max-w-3xl space-y-8 text-slate-700">
      <header>
        <h1 className="font-serif text-3xl text-navy-900">About CodeSwitch</h1>
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 font-medium text-amber-900" role="note">
          {DISCLAIMER}
        </div>
      </header>

      <section>
        <h2 className="font-serif text-xl text-navy-900">The problem</h2>
        <p className="mt-2">On 1 July 2024 India replaced its three core criminal laws:</p>
        <ul className="mt-3 space-y-2">
          {ACTS.map(([oldAct, newAct]) => (
            <li key={oldAct} className="card flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
              <span>{oldAct}</span>
              <span className="text-accent-500" aria-hidden>→</span>
              <span className="font-medium text-navy-900">{newAct}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3">
          Almost every section number changed. IPC 302 (murder) is now BNS 103(1); IPC 420 (cheating) is now BNS 318(4). Older
          judgments and textbooks use the old numbers, while new FIRs and exams use the new ones, so students have to work in both.
          CodeSwitch makes moving between them quick.
        </p>
      </section>

      <section>
        <h2 className="font-serif text-xl text-navy-900">How to use it</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5">
          <li><Link to="/" className="font-medium text-navy-600 hover:underline">Search</Link> by old or new section number (420, 498A, BNS 103) or by keyword (murder, cheating).</li>
          <li>Open a section to compare the old and new provisions side by side and see what changed.</li>
          <li>Paste a paragraph into the <Link to="/annotate" className="font-medium text-navy-600 hover:underline">Annotator</Link>. Every old section it finds is highlighted with its new equivalent, and you can copy the converted text.</li>
          <li>Create an account, save sections into <Link to="/decks" className="font-medium text-navy-600 hover:underline">decks</Link>, and practise them as flashcards. Cards you know well come back less often (after 1, 2, 4, 8 or 16 days).</li>
        </ol>
      </section>

      <section>
        <h2 className="font-serif text-xl text-navy-900">Data sources and accuracy</h2>
        <p className="mt-2">
          The table covers the most commonly cited IPC sections plus a few CrPC and Evidence Act sections. Summaries are short
          plain-English notes written for revision, not the statutory text.
        </p>
        <p className="mt-2">
          Every mapping is marked <strong>Unverified</strong> until it has been checked by hand against the official comparison
          tables and the Gazette text of the new Acts. If a section you need is missing, the Annotator still highlights it and shows
          “No mapping found” rather than guessing.
        </p>
      </section>
    </article>
  );
}
