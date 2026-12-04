import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  arenaLiveMarker,
  buildArenaAccessHref,
  type ArenaLiveMarker,
} from '@utils/arenaAccess';

type ArenaAccessEntryProps = {
  /** Variante visuelle : carte Accueil / bandeau Défis-Tournois. */
  variant?: 'card' | 'banner';
  className?: string;
  title?: string;
  lead?: string;
};

export function ArenaAccessEntry({
  variant = 'card',
  className,
  title = 'Arena',
  lead = 'Missions digitales en semaine · Arena Live le samedi.',
}: ArenaAccessEntryProps) {
  const navigate = useNavigate();
  const marker: ArenaLiveMarker = useMemo(() => arenaLiveMarker(), []);
  const liveActive = marker === 'live';

  return (
    <section
      className={['arena-access', `arena-access--${variant}`, className].filter(Boolean).join(' ')}
      aria-label="Accès Arena"
    >
      <div className="arena-access-head">
        <h2 className="arena-access-title">{title}</h2>
        <span
          className={`arena-access-live${liveActive ? ' is-on' : ''}`}
          aria-label={liveActive ? 'Arena Live en cours' : 'Repère Arena Live'}
        >
          <span className="arena-access-live-dot" aria-hidden />
          Live
        </span>
      </div>
      <p className="arena-access-lead">{lead}</p>
      <div className="arena-access-actions">
        <button
          type="button"
          className="arena-access-primary"
          onClick={() => navigate(buildArenaAccessHref('missions'))}
        >
          Participer
        </button>
        <button
          type="button"
          className="arena-access-secondary"
          onClick={() => navigate(buildArenaAccessHref('pedigree'))}
        >
          Suivre le Live
        </button>
      </div>
    </section>
  );
}
