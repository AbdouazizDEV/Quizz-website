import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Routes } from '@constants/Routes';
import type { MatchView } from './arenaMatchModel';

const PHASE_LABEL: Record<string, string> = {
  waiting: 'Attente',
  launched: 'Lancement',
  question_open: 'Question ouverte',
  paused: 'Pause',
  locked: 'Verrouillée',
  revealed: 'Révélation',
  correction: 'Correction',
  scored: 'Score',
  round_end: 'Fin de round',
};

const COMMAND_LABEL: Record<string, string> = {
  launch: 'Lancer la session',
  open_question: 'Ouvrir la question',
  pause: 'Pause collective',
  resume: 'Reprendre',
  lock: 'Verrouiller',
  reveal: 'Révéler le corrigé',
  correct: 'Ouvrir la correction',
  score: 'Comptabiliser',
  end_round: 'Fin du round',
};

const CONFIRM = new Set(['pause', 'lock', 'reveal', 'score', 'end_round']);

interface ArenaHostDeskProps {
  match: MatchView;
  busy: boolean;
  error: string | null;
  act: (path: string, body?: unknown) => Promise<boolean>;
  embedded?: boolean;
}

export function ArenaHostDesk({ match, busy, error, act, embedded = false }: ArenaHostDeskProps) {
  const navigate = useNavigate();
  const host = match.host;
  const [left, setLeft] = useState<number | null>(host?.remaining_ms ?? null);

  useEffect(() => {
    setLeft(host?.remaining_ms ?? null);
  }, [host?.sequence, host?.phase, host?.remaining_ms]);

  useEffect(() => {
    if (host?.phase !== 'question_open' || left == null) return undefined;
    const timer = window.setInterval(() => {
      setLeft((value) => (value == null ? value : Math.max(0, value - 250)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [host?.phase, host?.sequence, left == null]);

  const send = (command: string) => {
    if (CONFIRM.has(command)) {
      const label = COMMAND_LABEL[command] ?? command;
      if (!window.confirm(`${label} ? Cette action vaut pour tout le direct.`)) return;
    }
    void act('host', { command });
  };

  const seconds = left == null ? null : Math.ceil(left / 1000);

  const panel = (
    <>
      {embedded ? null : (
      <header className="arena-live-top">
        <button type="button" className="arena-live-back" onClick={() => navigate(Routes.ARENA)}>Arena</button>
        <div>
          <p className="arena-live-kicker">Animateur · {PHASE_LABEL[host?.phase ?? 'waiting'] ?? host?.phase}</p>
          <h1>{match.label}</h1>
        </div>
        <span className="arena-live-count">{seconds == null ? '—' : `${seconds}s`}        </span>
      </header>
      )}
      <section className="arena-call">
        <p className="arena-live-kicker">
          Session {host?.session_id ?? '—'} · round {host?.round_id ?? match.label} · question {host?.position || '—'} · séquence {host?.sequence ?? 0}
        </p>
        <h2>
          {host?.paused
            ? `Pause collective. Le temps restant est figé à ${seconds ?? 0} s.`
            : `${host?.accepted_count ?? 0} réponse${host?.accepted_count === 1 ? '' : 's'} acceptée${host?.accepted_count === 1 ? '' : 's'}.`}
        </h2>
        {host?.correct_option_id ? <p className="arena-call-key">Corrigé révélé : {host.correct_option_id}</p> : <p>Le corrigé reste masqué jusqu’à la révélation.</p>}
        {error ? <p className="arena-live-error">{error}</p> : null}
        <div className="arena-verdict">
          {(host?.commands ?? ['launch']).map((command) => (
            <button key={command} type="button" className="arena-verdict-btn" disabled={busy} onClick={() => send(command)}>
              {COMMAND_LABEL[command] ?? command}
            </button>
          ))}
        </div>
      </section>
    </>
  );

  return embedded ? panel : <div className="arena-live">{panel}</div>;
}
