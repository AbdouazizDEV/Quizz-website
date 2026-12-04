import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Routes } from '@constants/Routes';
import {
  EXPRESS_FLAG_KEY,
  fetchExpressStatus,
  startExpressSession,
  type ExpressCount,
  type ExpressStatus,
} from '@services/quiz/express/expressSession';
import { useQuizPlaySessionStore } from '@stores/quizPlaySessionStore';

export function ExpressLaunchPage() {
  const navigate = useNavigate();
  const bootstrap = useQuizPlaySessionStore((s) => s.bootstrap);
  const reset = useQuizPlaySessionStore((s) => s.reset);
  const [status, setStatus] = useState<ExpressStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchExpressStatus()
      .then((data) => {
        if (!cancelled) setStatus(data);
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger le quota Express.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const launch = async (count: ExpressCount) => {
    if (busy) return;
    if (status && status.remaining <= 0) {
      setError(
        status.premium
          ? 'Les deux sessions Quiz Express du jour sont utilisées.'
          : 'La session Quiz Express du jour est utilisée. Le Premium en ajoute une.',
      );
      return;
    }
    setBusy(true);
    setError(null);
    try {
      reset();
      const payload = await startExpressSession(count);
      sessionStorage.setItem(EXPRESS_FLAG_KEY, '1');
      bootstrap(payload, null, null, null, null, null);
      navigate(`/quiz/${encodeURIComponent(payload.quiz.id)}/play?express=1`, { replace: true });
    } catch (err) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : err instanceof Error
            ? err.message
            : null;
      setError(message || 'Lancement Express impossible.');
      setBusy(false);
      void fetchExpressStatus().then(setStatus).catch(() => undefined);
    }
  };

  return (
    <div className="gains-page gains-subpage">
      <div className="gains-sub-board" style={{ maxWidth: 560, margin: '0 auto' }}>
        <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)} style={{ marginBottom: 12 }}>
          Retour
        </button>
        <h1 style={{ marginTop: 0 }}>Quiz Express</h1>
        <p className="muted">
          Entraînement à la demande. Choisis 5 ou 10 questions. Le score reste propre à la session — il ne
          classe pas et ne qualifie pas à Arena.
        </p>
        {status ? (
          <p style={{ fontWeight: 700 }}>
            Quota du jour : {status.remaining}/{status.limit}
            {status.premium ? ' (Premium)' : ''}
          </p>
        ) : (
          <p className="muted">Chargement du quota…</p>
        )}
        <div style={{ display: 'grid', gap: 12, marginTop: 20 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || (status?.remaining ?? 1) <= 0}
            onClick={() => void launch(5)}
          >
            Lancer 5 questions
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || (status?.remaining ?? 1) <= 0}
            onClick={() => void launch(10)}
          >
            Lancer 10 questions
          </button>
        </div>
        {error ? (
          <p className="error-text" role="alert" style={{ marginTop: 16 }}>
            {error}
          </p>
        ) : null}
        {!status?.premium && status && status.remaining <= 0 ? (
          <button type="button" className="btn btn-ghost" style={{ marginTop: 16 }} onClick={() => navigate(Routes.PREMIUM)}>
            Voir Premium
          </button>
        ) : null}
      </div>
    </div>
  );
}
