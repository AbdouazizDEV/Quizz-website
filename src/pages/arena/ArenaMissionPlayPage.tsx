import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QuizAnswerGrid } from '@components/ui/quiz/play/QuizAnswerGrid';
import { QuizQuestionHeader } from '@components/ui/quiz/play/QuizQuestionHeader';
import { Routes } from '@constants/Routes';
import { apiClient } from '@services/api/apiClient';
import { errorText } from './arenaMatchModel';

interface MissionQuestion {
  position: number;
  question_text: string;
  options: Array<{ id: string; label: string }>;
  question_seconds: number;
  remaining_ms: number;
}

interface MissionAttempt {
  attempt_id: string;
  status: string;
  progress: { answered: number; total: number };
  awaiting_result: boolean;
  question: MissionQuestion | null;
  reason?: string;
  score?: number;
}

export function ArenaMissionPlayPage() {
  const { universe = '' } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<MissionAttempt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);

  const resume = useCallback(async () => {
    try {
      const response = await apiClient.post<MissionAttempt>(`/arena/missions/${encodeURIComponent(universe)}/attempt`);
      setAttempt(response.data);
      setRemaining(response.data.question?.remaining_ms ?? 0);
      setError(null);
    } catch (err) {
      setError(errorText(err, 'Mission indisponible.'));
    }
  }, [universe]);

  useEffect(() => {
    void resume();
  }, [resume]);

  /** QZ-221 — détection sortie/retour d’onglet (signal seul, timer serveur inchangé). */
  useEffect(() => {
    if (!attempt?.attempt_id || attempt.awaiting_result || attempt.status === 'submitted') return;
    const report = (kind: 'screen_blur' | 'screen_focus') => {
      void apiClient
        .post(`/arena/missions/${encodeURIComponent(universe)}/integrity-signal`, {
          kind,
          platform: 'web',
          position: attempt.question?.position,
        })
        .catch(() => undefined);
    };
    const onVisibility = () => {
      report(document.visibilityState === 'hidden' ? 'screen_blur' : 'screen_focus');
      if (document.visibilityState === 'visible') void resume();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [attempt?.attempt_id, attempt?.awaiting_result, attempt?.status, attempt?.question?.position, universe, resume]);

  useEffect(() => {
    if (!attempt?.question || attempt.awaiting_result) return;
    setRemaining(attempt.question.remaining_ms);
    const timer = window.setInterval(() => {
      setRemaining((value) => Math.max(0, value - 250));
    }, 250);
    return () => window.clearInterval(timer);
  }, [attempt?.question?.position, attempt?.question?.remaining_ms, attempt?.awaiting_result]);

  useEffect(() => {
    if (!attempt?.question || attempt.awaiting_result || remaining > 0 || busy) return;
    void resume();
  }, [remaining, attempt?.question?.position, attempt?.awaiting_result, busy, resume]);

  const answer = async (optionId: string) => {
    if (!attempt?.question || picked || busy) return;
    setPicked(optionId);
    setBusy(true);
    try {
      const response = await apiClient.post<MissionAttempt>(`/arena/missions/${encodeURIComponent(universe)}/answers`, {
        position: attempt.question.position,
        option_id: optionId,
      });
      setAttempt(response.data);
      setRemaining(response.data.question?.remaining_ms ?? 0);
      setError(null);
    } catch (err) {
      setError(errorText(err, 'Réponse refusée.'));
    } finally {
      setPicked(null);
      setBusy(false);
    }
  };

  if (!attempt && !error) {
    return (
      <div className="arena-live">
        <header className="arena-live-top">
          <button type="button" className="arena-live-back" onClick={() => navigate(Routes.ARENA)}>Arena</button>
          <h1>Mission</h1>
        </header>
        <p className="arena-live-kicker">Ouverture de la mission…</p>
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="arena-live">
        <header className="arena-live-top">
          <button type="button" className="arena-live-back" onClick={() => navigate(Routes.ARENA)}>Arena</button>
          <h1>Mission</h1>
        </header>
        <p className="arena-live-error">{error}</p>
      </div>
    );
  }

  if (attempt?.awaiting_result || !attempt?.question) {
    return (
      <div className="arena-live">
        <header className="arena-live-top">
          <button type="button" className="arena-live-back" onClick={() => navigate(Routes.ARENA)}>Arena</button>
          <div>
            <p className="arena-live-kicker">Quiz individuel</p>
            <h1>{universe}</h1>
          </div>
        </header>
        <section className="arena-wait">
          <p>{attempt?.reason ?? 'Mission terminée. Le score sera publié dans le classement.'}</p>
          {typeof attempt?.score === 'number' ? <p className="arena-live-kicker">Score : {attempt.score}</p> : null}
          <button type="button" className="arena-send" onClick={() => navigate(Routes.ARENA)}>Retour Arena</button>
        </section>
      </div>
    );
  }

  const question = attempt.question;
  const secondsLeft = Math.ceil(remaining / 1000);

  return (
    <div className="quiz-play-page arena-question-play">
      <div className="quiz-play-scroll">
        <div className="quiz-play-stage">
          <p className="arena-question-banner">
            Arena · quiz individuel · {attempt.progress.answered + 1}/{attempt.progress.total} · {secondsLeft}s
          </p>
          <div className="quiz-play-body">
            <QuizQuestionHeader questionText={question.question_text} />
            <QuizAnswerGrid
              questionId={`arena-solo-${question.position}`}
              options={question.options}
              selectedId={picked}
              correctId=""
              revealed={false}
              onSelect={(optionId) => void answer(optionId)}
            />
          </div>
          {error ? <p className="arena-live-error">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
