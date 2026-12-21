interface Props {
  loading: boolean;
  onClick: () => void;
}

export function EnhanceButton({ loading, onClick }: Props) {
  return (
    <button type="button" className="enhance" disabled={loading} aria-busy={loading} onClick={onClick}>
      {loading ? <span className="spinner" aria-hidden="true" /> : <span aria-hidden="true">✨</span>}
      {loading ? "Enhancing…" : "Enhance"}
    </button>
  );
}
