import type { ReactNode } from 'react';
import { Brackets } from './Brackets';
import './Panel.css';

interface PanelProps {
  className?: string;
  children: ReactNode;
}

/** Dark, hairline-bordered surface with lock-on corner brackets: the site's basic container. */
export function Panel({ className = '', children }: PanelProps) {
  return (
    <div className={`panel ${className}`}>
      <Brackets />
      {children}
    </div>
  );
}
