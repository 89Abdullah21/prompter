import { useEffect, useEffectEvent } from "react";

const DURATION_MS = 8000;

interface Props {
  message: string;
  isError?: boolean;
  onUndo?: () => void;
  onClose: () => void;
}

/** Closes itself after a few seconds. Give each new toast its own `key` to restart the timer. */
export function Toast({ message, isError = false, onUndo, onClose }: Props) {
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const timer = setTimeout(() => close(), DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={isError ? "toast error" : "toast"} role={isError ? "alert" : "status"}>
      <span>{message}</span>
      {onUndo && (
        <>
          <span aria-hidden="true">·</span>
          <button type="button" className="link" onClick={onUndo}>
            Undo
          </button>
        </>
      )}
      {isError && (
        <button type="button" className="link" aria-label="Close" onClick={onClose}>
          ✕
        </button>
      )}
    </div>
  );
}
