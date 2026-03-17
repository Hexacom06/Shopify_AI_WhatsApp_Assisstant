// src/components/Knob.tsx
import React from 'react';
import './Knob.css';

export interface KnobProps {
  selected: boolean;
  ariaLabel: string;
  onClick: () => void;
}

export function Knob({ selected, ariaLabel, onClick }: KnobProps) {
  return (
    <button
      type="button"
      className={`knob ${selected ? 'knob--selected' : ''}`}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      <div className="knob__track">
        <div className="knob__thumb" />
      </div>
    </button>
  );
}
