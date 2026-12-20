import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Routes } from '@constants/Routes';
import { ArenaHostDesk } from './ArenaHostDesk';
import { ArenaPlayerRoom } from './ArenaPlayerRoom';
import { ArenaRefereeDesk } from './ArenaRefereeDesk';
import { rememberResult } from './arenaMatchModel';
import { useArenaMatch } from './useArenaMatch';

export function ArenaLivePage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const root = `/arena/bracket/matches/${encodeURIComponent(code ?? '')}`;
  const { match, error, busy, act } = useArenaMatch(root);
  const leaving = useRef(false);

  useEffect(() => {
    if (!match || match.phase !== 'finished' || leaving.current) return;
    leaving.current = true;
    void rememberResult(match, { code }).finally(() => {
      navigate(Routes.ARENA, { replace: true });
    });
  }, [match, code, navigate]);

  if (!match) {
    return (
      <div className="arena-live">
        <header className="arena-live-top">
          <button type="button" className="arena-live-back" onClick={() => navigate(Routes.ARENA)}>Arena</button>
          <h1>Match</h1>
        </header>
        <p className={error ? 'arena-live-error' : 'arena-live-kicker'}>{error ?? 'Connexion au match…'}</p>
      </div>
    );
  }

  if (match.phase === 'finished') return <div className="arena-live"><p>Retour vers Arena…</p></div>;

  if (match.role === 'animateur') return <ArenaHostDesk match={match} busy={busy} error={error} act={act} />;
  if (match.role === 'referee') return <ArenaRefereeDesk match={match} busy={busy} error={error} act={act} />;
  return <ArenaPlayerRoom match={match} busy={busy} error={error} act={act} />;
}
