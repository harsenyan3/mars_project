import { Brackets } from '../ui/Brackets';
import { ScrambleText } from '../ui/ScrambleText';
import './SuccessFlash.css';

interface SuccessFlashProps {
  show: boolean;
}

/** Full-screen "message sent" HUD confirmation: brackets lock on, the status decodes in. */
export function SuccessFlash({ show }: SuccessFlashProps) {
  if (!show) return null;

  return (
    <div className="success-flash" role="status">
      <div className="success-message reveal is-inview">
        <Brackets />
        <p className="success-status">
          <ScrambleText text="TRANSMISSION COMPLETE" duration={600} delay={250} />
        </p>
        <h3 className="success-title">Message sent</h3>
        <p className="success-text">We'll get back to you soon.</p>
        <span className="success-bar" aria-hidden="true" />
      </div>
    </div>
  );
}
