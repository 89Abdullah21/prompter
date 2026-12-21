import { useState } from "react";

interface Props {
  text: string;
  onReplace: () => void;
  onDismiss: () => void;
}

export function PreviewPanel({ text, onReplace, onDismiss }: Props) {
  const [copyLabel, setCopyLabel] = useState("Copy");

  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setCopyLabel("Copied"),
      () => setCopyLabel("Copy failed"),
    );

  return (
    <section className="panel" role="dialog" aria-label="Enhanced prompt">
      <h2>Enhanced prompt</h2>
      <div className="preview" tabIndex={0}>
        {text}
      </div>
      <div className="actions">
        <button type="button" className="primary" onClick={onReplace}>
          Replace
        </button>
        <button type="button" onClick={copy}>
          {copyLabel}
        </button>
        <button type="button" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </section>
  );
}
