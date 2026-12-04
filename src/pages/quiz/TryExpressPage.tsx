import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';

import { TimerFastIcon } from '@components/ui/icons/TimerFastIcon';
import { TRY_EXPRESS_PAYLOAD } from '@constants/tryExpressDemo';
import { Routes } from '@constants/Routes';
import { pointsForDifficulty } from '@domain/quiz/difficultyPoints';

type Phase = 'play' | 'result';

export function TryExpressPage() {
  const navigate = useNavigate();
  const questions = TRY_EXPRESS_PAYLOAD.questions;
  const [phase, setPhase] = useState<Phase>('play');
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answersDone, setAnswersDone] = useState(0);

  const question = questions[index] ?? null;
  const maxScore = useMemo(
    () => questions.reduce((sum, q) => sum + pointsForDifficulty(q.difficulty), 0),
    [questions],
  );

  useEffect(() => {
    document.title = 'Essayer un quiz — Quizz+';
  }, []);

  const onPick = useCallback(
    (optionId: string) => {
      if (!question || revealed) return;
      const isCorrect = optionId === question.correctOptionId;
      const pts = pointsForDifficulty(question.difficulty);
      setSelectedId(optionId);
      setRevealed(true);
      setAnswersDone((n) => n + 1);
      if (isCorrect) {
        setScore((s) => s + pts);
        setCorrectCount((c) => c + 1);
      }
    },
    [question, revealed],
  );

  const onContinue = useCallback(() => {
    if (!revealed) return;
    if (index >= questions.length - 1) {
      setPhase('result');
      return;
    }
    setIndex((i) => i + 1);
    setSelectedId(null);
    setRevealed(false);
  }, [index, questions.length, revealed]);

  const encouragement = useMemo(() => {
    if (correctCount >= questions.length) return 'Score parfait — tu as le goût du défi.';
    if (correctCount >= Math.ceil(questions.length * 0.6)) {
      return 'Belle série ! Imagine ce que tu peux faire en mode défi.';
    }
    return 'Bon démarrage — avec un compte, chaque partie te fait progresser.';
  }, [correctCount, questions.length]);

  if (phase === 'result') {
    return (
      <div className="try-root">
        <div className="try-bg" aria-hidden />
        <header className="try-top">
          <button type="button" className="try-back" onClick={() => navigate(Routes.LANDING)}>
            Retour
          </button>
          <div className="try-brand">
            <img src="/assets/icons/logo.png" alt="" width={28} height={28} />
            <span>
              uizz<span>+</span>
            </span>
          </div>
        </header>

        <main className="try-result">
          <div className="try-result-card">
            <div className="try-result-badge" aria-hidden>
              <TimerFastIcon height="1.4em" />
            </div>
            <p className="try-kicker">Quiz Express · 5 questions</p>
            <h1>Bravo — tu as marqué des points</h1>
            <div className="try-score-ring" aria-label={`${score} points`}>
              <strong>{score}</strong>
              <span>pts</span>
            </div>
            <p className="try-score-meta">
              {correctCount}/{questions.length} bonnes réponses · max {maxScore}
            </p>
            <p className="try-encourage">{encouragement}</p>
            <p className="try-pitch">
              Crée un compte pour jouer, suivre ton score et relever tes défis entre amis.
            </p>
            <div className="try-cta-row">
              <Link to={Routes.CREATE_ACCOUNT_TYPE} className="lp-btn lp-btn--gold">
                Créer mon compte
              </Link>
              <Link to={Routes.LOGIN} className="lp-btn lp-btn--dark">
                Se connecter
              </Link>
            </div>
            <button
              type="button"
              className="try-replay"
              onClick={() => {
                setPhase('play');
                setIndex(0);
                setSelectedId(null);
                setRevealed(false);
                setScore(0);
                setCorrectCount(0);
                setAnswersDone(0);
              }}
            >
              Rejouer la démo
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!question) return null;

  const progress = ((index + (revealed ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="try-root">
      <div className="try-bg" aria-hidden />
      <header className="try-top">
        <button type="button" className="try-back" onClick={() => navigate(Routes.LANDING)}>
          Retour
        </button>
        <div className="try-brand">
          <img src="/assets/icons/logo.png" alt="" width={28} height={28} />
          <span>
            uizz<span>+</span>
          </span>
        </div>
        <div className="try-score-chip">{score} pts</div>
      </header>

      <main className="try-play">
        <div className="try-progress" aria-hidden>
          <span style={{ width: `${Math.max(progress, (index / questions.length) * 100)}%` }} />
        </div>
        <p className="try-kicker">
          Question {index + 1}/{questions.length}
          {answersDone > 0 ? ` · ${correctCount} bonne${correctCount > 1 ? 's' : ''}` : ''}
        </p>
        <h1 className="try-question">{question.questionText}</h1>
        <div className="try-options">
          {question.options.map((opt, i) => {
            const letter = String.fromCharCode(65 + i);
            const isSelected = selectedId === opt.id;
            const isCorrect = opt.id === question.correctOptionId;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={revealed}
                className={clsx(
                  'try-option',
                  revealed && isCorrect && 'try-option--correct',
                  revealed && isSelected && !isCorrect && 'try-option--wrong',
                )}
                onClick={() => onPick(opt.id)}
              >
                <span>{letter}</span>
                <b>{opt.label}</b>
              </button>
            );
          })}
        </div>
        {revealed ? (
          <div className="try-feedback">
            <p>
              {selectedId === question.correctOptionId
                ? `+${pointsForDifficulty(question.difficulty)} pts`
                : `Bonne réponse : ${question.options.find((o) => o.id === question.correctOptionId)?.label}`}
            </p>
            {question.explanation ? <p className="try-fact">{question.explanation}</p> : null}
            <button type="button" className="lp-btn lp-btn--gold" onClick={onContinue}>
              {index >= questions.length - 1 ? 'Voir mon score' : 'Question suivante'}
            </button>
          </div>
        ) : null}
      </main>
    </div>
  );
}
