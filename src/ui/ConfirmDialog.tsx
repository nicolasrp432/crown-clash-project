import { useEffect, useRef } from 'react';

/**
 * A small confirmation (CC-123) for things that cannot be taken back lightly: restarting or
 * abandoning a game, resigning, a draw offer handed across the table. Escape or the second button
 * cancels; focus starts on the safe choice.
 */
export function ConfirmDialog({ title, text, confirm, cancel = 'Cancelar', danger = false, onConfirm, onCancel }: {
  title: string; text: string; confirm: string; cancel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const safe = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    safe.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);
  return <div className="confirm-overlay" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text" onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
    <div className="confirm-card">
      <h2 id="confirm-title">{title}</h2>
      <p id="confirm-text">{text}</p>
      <div className="confirm-actions">
        <button ref={safe} onClick={onCancel}>{cancel}</button>
        <button className={danger ? 'confirm-danger' : 'confirm-go'} onClick={onConfirm}>{confirm}</button>
      </div>
    </div>
  </div>;
}
