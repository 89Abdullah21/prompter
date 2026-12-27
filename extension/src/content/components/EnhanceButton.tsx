interface Props {
  loading: boolean;
  onClick: () => void;
}

export function EnhanceButton({ loading, onClick }: Props) {
  return (
    <button type="button" className="enhance" disabled={loading} aria-busy={loading} onClick={onClick}>
      <svg className="sparkles" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path className="star big" d="M10 4c1.2 5.6 3.4 7.8 9 9-5.6 1.2-7.8 3.4-9 9-1.2-5.6-3.4-7.8-9-9 5.6-1.2 7.8-3.4 9-9z" />
        <path className="star small" d="M19 1c.6 2.6 1.4 3.4 4 4-2.6.6-3.4 1.4-4 4-.6-2.6-1.4-3.4-4-4 2.6-.6 3.4-1.4 4-4z" />
      </svg>
      {loading ? "Enhancing…" : "Enhance"}
      {!loading && (
        <span className="tip" aria-hidden="true">
          Improve this prompt
        </span>
      )}
    </button>
  );
}
