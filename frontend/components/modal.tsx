'use client';

import {useEffect, useRef} from 'react';

/** A native modal dialog provides keyboard focus trapping and focus restoration. */
export function Modal({labelledBy, onClose, children}: {labelledBy: string; onClose: () => void; children: React.ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
    return () => { if (node.open) node.close(); previous?.focus(); };
  }, []);
  return <dialog ref={dialog} className="dialog native-dialog" aria-labelledby={labelledBy}
    onCancel={event => {event.preventDefault(); onClose();}}
    onClick={event => {if (event.target === event.currentTarget) onClose();}}>{children}</dialog>;
}
