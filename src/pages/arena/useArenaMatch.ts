import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '@services/api/apiClient';
import { errorText, type MatchView } from './arenaMatchModel';

/** Poll adaptatif : plus serré en live / question ouverte, plus large en attente. */
function pollIntervalMs(match: MatchView | null): number {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return 8_000;
  if (!match) return 2_500;
  if (match.phase === 'finished') return 10_000;
  if (match.phase === 'live' || match.phase === 'sudden_death') {
    return match.question ? 1_000 : 2_000;
  }
  if (match.phase === 'checkin' || match.phase === 'registration') return 3_000;
  return 4_000;
}

export function useArenaMatch(root: string) {
  const [match, setMatch] = useState<MatchView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const matchRef = useRef<MatchView | null>(null);
  const timerRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get<MatchView>(root);
      matchRef.current = response.data;
      setMatch(response.data);
      setError(null);
    } catch (err) {
      setError(errorText(err, 'Match indisponible.'));
    }
  }, [root]);

  useEffect(() => {
    let cancelled = false;

    const clear = () => {
      if (timerRef.current != null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const schedule = () => {
      clear();
      if (cancelled) return;
      const delay = pollIntervalMs(matchRef.current);
      timerRef.current = window.setTimeout(() => {
        void (async () => {
          await load();
          schedule();
        })();
      }, delay);
    };

    void load().then(schedule);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void load().then(schedule);
      } else {
        schedule();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      clear();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load]);

  const act = useCallback(async (path: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      const response = await apiClient.post<MatchView>(`${root}/${path}`, body ?? {});
      matchRef.current = response.data;
      setMatch(response.data);
      return true;
    } catch (err) {
      setError(errorText(err, 'Action refusée.'));
      return false;
    } finally {
      setBusy(false);
    }
  }, [root]);

  return { match, error, busy, act };
}
