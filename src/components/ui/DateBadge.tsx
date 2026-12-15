import { formatConcertDate } from '../../utils/concertDates';
import { Brackets } from './Brackets';
import './DateBadge.css';

interface DateBadgeProps {
  date: string;
  /** Extra mono text after the year, e.g. the show time */
  meta?: string;
  size?: 'md' | 'sm';
  className?: string;
}

/** Bracketed show date: month/day in vermilion, year (and time) in mono grey. */
export function DateBadge({ date, meta, size = 'md', className = '' }: DateBadgeProps) {
  const { monthDay, year } = formatConcertDate(date);
  return (
    <div className={`date-badge date-badge--${size} ${className}`}>
      <Brackets />
      <span className="date-badge-day">{monthDay}</span>
      <span className="date-badge-meta">
        {year}
        {meta ? ` · ${meta}` : ''}
      </span>
    </div>
  );
}
