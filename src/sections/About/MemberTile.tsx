import { Brackets } from '../../components/ui/Brackets';
import { BandMember } from '../../types';
import './MemberTile.css';

interface MemberTileProps {
  member: BandMember;
}

/** Member photo with a HUD caption. Hover (or selection on mobile): scan line sweeps, brackets lock on, full colour. */
export function MemberTile({ member }: MemberTileProps) {
  return (
    <figure className="member-tile has-brackets">
      <Brackets trigger="hover" />
      <div className="member-tile-frame">
        <img src={member.image} alt={member.name} className="member-tile-img" loading="lazy" decoding="async" />
        <span className="member-tile-scan" aria-hidden="true" />
      </div>
      <figcaption className="member-tile-caption">
        <span className="member-tile-name">{member.name}</span>
        <span className="member-tile-role">{member.role}</span>
      </figcaption>
    </figure>
  );
}
