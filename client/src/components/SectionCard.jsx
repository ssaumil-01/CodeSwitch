import { Link } from 'react-router-dom';
import { ChangeTag, VerifiedBadge } from './ui';
import { newLabel, oldLabel } from '../lib/format';

export default function SectionCard({ section }) {
  return (
    <Link to={`/sections/${section._id}`} className="card block transition hover:border-navy-600 hover:shadow">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-lg text-navy-900">
        <span>{oldLabel(section)}</span>
        <span className="text-accent-500" aria-hidden>→</span>
        <span className="font-semibold">{newLabel(section)}</span>
      </div>
      <p className="mt-1 text-sm text-slate-700">{section.title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <ChangeTag type={section.changeType} />
        <VerifiedBadge verified={section.verified} />
      </div>
    </Link>
  );
}
