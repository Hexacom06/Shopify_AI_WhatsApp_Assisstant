import React, { useEffect, useState } from 'react';

export function Toast({ text, onClose, duration = 2500 }: { text: string; onClose: () => void; duration?: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => {
      setOpen(false);
      onClose();
    }, duration);
    return () => clearTimeout(t);
  }, [duration, onClose]);
  if (!open) return null;
  return (
    <div
      style={{
        position: 'fixed',
        right: 16,
        bottom: 16,
        background: '#111',
        color: '#fff',
        padding: '10px 14px',
        borderRadius: 8,
        boxShadow: '0 8px 24px rgba(0,0,0,.25)',
        zIndex: 99999,
        maxWidth: 360,
        fontSize: 14,
      }}
    >
      {text}
    </div>
  );
}

