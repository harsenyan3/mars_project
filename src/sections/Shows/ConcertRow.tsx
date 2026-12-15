import { ButtonLink } from '../../components/ui/Button';
import { DateBadge } from '../../components/ui/DateBadge';
import { Concert } from '../../types';
import './ConcertRow.css';

interface ConcertRowProps {
  concert: Concert;
}

/** One tour-list row: date · city/venue · tickets. */
export function ConcertRow({ concert }: ConcertRowProps) {
  return (
    <article className="concert-row has-brackets">
      <DateBadge date={concert.date} meta={concert.time} className="concert-row-date" />
      <div className="concert-row-place">
        <h3 className="concert-row-city">{concert.location}</h3>
        <p className="concert-row-venue">{concert.venue}</p>
      </div>
      <div className="concert-row-action">
        {concert.ticketed && concert.tickets ? (
          <ButtonLink
            variant="outline"
            size="sm"
            arrow="external"
            href={concert.tickets}
            target="_blank"
            rel="noopener noreferrer"
          >
            Tickets
          </ButtonLink>
        ) : (
          <span className="concert-row-tag">{concert.label || 'Free entry'}</span>
        )}
      </div>
    </article>
  );
}
