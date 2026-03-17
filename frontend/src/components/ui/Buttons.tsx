import * as React from 'react';
import { cn } from '../../utils/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  leftIcon?: React.ReactNode;
}

export default function Button({ variant = 'primary', size = 'md', leftIcon, className, children, ...props }: ButtonProps) {
  const base = 'inline-flex items-center justify-center rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
  const byVariant: Record<Variant, string> = {
    primary: 'bg-black text-white hover:bg-gray-800',
    secondary: 'bg-white text-gray-900 border border-gray-300 hover:bg-gray-50',
    ghost: 'bg-transparent text-gray-900 hover:bg-gray-100',
  };
  const bySize: Record<Size, string> = {
    sm: 'h-9 px-3 text-sm',
    md: 'h-10 px-4 text-sm',
  };
  return (
    <button className={cn(base, byVariant[variant], bySize[size], className)} {...props}>
      {leftIcon && <span className="mr-2 h-4 w-4">{leftIcon}</span>}
      {children}
    </button>
  );
}