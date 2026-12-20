import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QuizAnswerGrid } from '@components/ui/quiz/play/QuizAnswerGrid';
import { QuizQuestionHeader } from '@components/ui/quiz/play/QuizQuestionHeader';
import { Routes } from '@constants/Routes';
import { connectedSchools, formatHour, type MatchView } from './arenaMatchModel';

interface ArenaPlayerRoomProps {
  match: MatchView;
  busy: boolean;
  error: string | null;
  act: (path: string, body?: unknown) => Promise<boolean>;
}

export function ArenaPlayerRoom({ match, busy, error, act }: ArenaPlayerRoomProps) {
  const navigate = useNavigate();
  const question = match.question ?? null;
  const [mode, setMode] = useState<'wait' | 'launch' | 'play'>('wait');
  const [count, setCount] = useState(3);
  const [launched, setLaunched] = useState<number | null>(null);
  const [replyFor, setReplyFor] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const here = Boolean(match.present || match.registered);
  const isStage = match.format === 'stage_final';
  const rivals = isStage
    ? (match.players ?? []).map((player) => ({
        pseudonym: player.pseudonym,
        campus: player.campus,
        score: player.score,
        mine: player.mine,
        connected: player.connected,
      }))
    : connectedSchools(match);
  const needed = isStage ? 5 : 2;
  const hostDriven = Boolean(match.host && match.host.phase !== 'waiting' && match.host.phase !== 'launched');
  const offerReply = Boolean(
    !isStage
    && question
    && question.stage === 'reply'
    && question.can_answer
    && replyFor !== question.position
    && mode !== 'play',
  );

  useEffect(() => {
    if (match.host?.phase === 'question_open' && question) setMode('play');
  }, [match.host?.phase, question]);

  useEffect(() => {
    if (hostDriven) return;
    if (mode === 'play' && (!question || !question.can_answer)) setMode('wait');
  }, [mode, question, hostDriven]);

  useEffect(() => {
    if (!question?.can_answer || question.stage !== 'open') return;
    if (launched === question.position || mode === 'play' || mode === 'launch') return;
    setLaunched(question.position);
    setCount(3);
    setPicked(null);
    setMode('launch');
  }, [question?.position, question?.stage, question?.can_answer, launched, mode]);

  useEffect(() => {
    if (mode !== 'launch') return;
    if (count <= 0) {
      setMode('play');
      return;
    }
    const timer = window.setTimeout(() => setCount((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [mode, count]);

  const answer = async (optionId: string) => {
    if (!question || picked) return;
    setPicked(optionId);
    const ok = hostDriven
      ? await act('host-answer', { option_id: optionId })
      : await act('buzz', { position: question.position, option_id: optionId });
    if (!ok) setPicked(null);
    if (ok && !hostDriven) setMode('wait');
  };

  const waitingCopy = () => {
    if (!match.enrolled && !isStage) return 'Inscris d’abord ton établissement dans Arena. Ce créneau ne crée pas l’inscription.';
    if ((match.phase === 'checkin' || match.phase === 'registration') && !here) {
      return `Présente-toi avant ${formatHour(match.starts_at)}.`;
    }
    if (match.phase === 'before') return `La présentation ouvre à ${match.opens_at}.`;
    if (!here) return 'La tolérance de 5 minutes est passée.';
    if (match.phase === 'sudden_death' || match.sudden_death) {
      return question?.sudden_death
        ? 'Mort subite en cours. Prépare-toi.'
        : 'Égalité : l’arbitre va lancer la mort subite.';
    }
    if (match.host?.phase === 'paused') {
      const seconds = match.host.remaining_ms == null ? '' : ` ${Math.ceil(match.host.remaining_ms / 1000)} s`;
      return match.host.my_option_id
        ? `Pause collective.${seconds} Ta réponse est conservée. Les nouvelles réponses sont bloquées.`
        : `Pause collective.${seconds} Les nouvelles réponses sont bloquées.`;
    }
    if (match.host?.phase === 'question_open') return 'L’animateur a ouvert la question.';
    if (match.host?.correct_option_id) return `Corrigé révélé : ${match.host.correct_option_id}.`;
    if (question?.stage === 'awaiting_referee') return 'Réponse envoyée. L’arbitre tranche.';
    if (question?.stage === 'reply' && !question.can_answer) return 'La réplique est ouverte pour l’autre établissement.';
    if (question?.stage === 'open' && !question.can_answer) return 'Une réponse est déjà devant l’arbitre.';
    if (rivals.filter((row) => row.connected !== false).length < needed) {
      return isStage ? 'Tu es sur scène. On attend les autres finalistes.' : 'Tu es en lice. On attend l’autre établissement.';
    }
    return isStage
      ? 'Les finalistes sont connectés. L’arbitre lance les questions de scène.'
      : 'Les deux établissements sont connectés. L’arbitre va lancer la question.';
  };

  return (
    <div className="arena-live">
      {mode !== 'play' ? (
        <>
          <header className="arena-live-top">
            <button type="button" className="arena-live-back" onClick={() => navigate(Routes.ARENA)}>Arena</button>
            <div>
              <p className="arena-live-kicker">Salle d’attente · {match.referee}</p>
              <h1>{match.label}</h1>
            </div>
          </header>
          <section className="arena-wait">
            <div className="arena-radar" aria-hidden="true"><span /><span /></div>
            <p>{waitingCopy()}</p>
            <div className="arena-versus">
              {rivals.length === 0 ? <article className="arena-fighter is-waiting"><strong>Aucun joueur</strong></article> : null}
              {rivals.map((school) => (
                <article key={`${school.campus}-${school.pseudonym}`} className="arena-fighter">
                  <strong>{school.pseudonym}{school.mine ? ' · toi' : ''}</strong>
                  <p>{school.campus}</p>
                  <b key={school.score}>{school.score}</b>
                </article>
              ))}
            </div>
            {error ? <p className="arena-live-error">{error}</p> : null}
            {match.enrolled && (match.phase === 'checkin' || match.phase === 'registration') && !here ? (
              <button type="button" className="arena-send" disabled={busy} onClick={() => void act('checkin')}>
                Je me présente
              </button>
            ) : null}
          </section>
        </>
      ) : question ? (
        <div className="quiz-play-page arena-question-play">
          <div className="quiz-play-scroll">
            <div className="quiz-play-stage">
              <p className="arena-question-banner">
                Arena · {match.label} · question {question.position}
                {match.host?.remaining_ms != null ? ` · ${Math.ceil(match.host.remaining_ms / 1000)} s` : ''}
                {match.host?.phase === 'paused' ? ' · pause' : ''}
              </p>
              <div className="quiz-play-body">
                <QuizQuestionHeader questionText={question.text} />
                <QuizAnswerGrid
                  questionId={`arena-${question.position}`}
                  options={question.options ?? []}
                  selectedId={picked}
                  correctId={match.host?.correct_option_id ?? ''}
                  revealed={Boolean(match.host?.correct_option_id)}
                  onSelect={(optionId) => {
                    if (match.host?.phase === 'paused' || question.can_answer === false) return;
                    void answer(optionId);
                  }}
                />
              </div>
            </div>
          </div>
          {error ? <p className="arena-live-error">{error}</p> : null}
        </div>
      ) : null}

      {mode === 'launch' ? (
        <div className="quiz-results-processing-backdrop" role="dialog" aria-modal="true" aria-labelledby="arena-launch-title">
          <div className="quiz-results-processing-card">
            <div className="quiz-results-processing-loader" aria-hidden="true">
              <span className="quiz-results-processing-ring quiz-results-processing-ring--outer" />
              <span className="quiz-results-processing-ring quiz-results-processing-ring--inner" />
              <span className="quiz-results-processing-core">{count}</span>
            </div>
            <h2 id="arena-launch-title" className="quiz-results-processing-title">L’arbitre lance la question</h2>
            <p className="quiz-results-processing-subtitle">Prépare ta réponse</p>
          </div>
        </div>
      ) : null}

      {offerReply ? (
        <div className="arena-modal" role="dialog" aria-modal="true" aria-labelledby="arena-reply-title">
          <div className="arena-modal-backdrop" />
          <article className="arena-modal-card">
            <p className="arena-live-kicker">Droit de réplique</p>
            <h2 id="arena-reply-title">L’arbitre t’ouvre la question</h2>
            <p>Une seule réplique. Après ta réponse, tu retrouves la salle d’attente.</p>
            <button
              type="button"
              className="arena-send"
              onClick={() => {
                if (!question) return;
                setReplyFor(question.position);
                setPicked(null);
                setMode('play');
              }}
            >
              Accepter la réplique
            </button>
          </article>
        </div>
      ) : null}
    </div>
  );
}
