// Small presentational building blocks used across pages.

const TAG_STYLES = {
  renumbered: 'bg-navy-50 text-navy-700 ring-navy-100',
  modified: 'bg-accent-100 text-accent-600 ring-amber-200',
  new: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  repealed: 'bg-red-50 text-red-700 ring-red-200',
  merged: 'bg-violet-50 text-violet-700 ring-violet-200',
};

export function ChangeTag({ type }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ${TAG_STYLES[type] || ''}`}>
      {type}
    </span>
  );
}

export function VerifiedBadge({ verified }) {
  return verified ? (
    <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
      Verified
    </span>
  ) : (
    <span
      title="Not yet checked against the official Gazette text"
      className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-300"
    >
      Unverified
    </span>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-slate-500" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-navy-100 border-t-navy-700" />
      {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 font-medium underline">
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-lg border border-dashed border-navy-100 bg-white/60 p-8 text-center">
      <p className="font-medium text-navy-800">{title}</p>
      {children && <div className="mt-2 text-sm text-slate-600">{children}</div>}
    </div>
  );
}
