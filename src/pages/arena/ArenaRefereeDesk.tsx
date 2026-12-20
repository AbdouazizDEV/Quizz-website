import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Routes } from '@constants/Routes';
import { ArenaHostDesk } from './ArenaHostDesk';
import { connectedSchools, type MatchSchool, type MatchView, type StagePlayerView } from './arenaMatchModel';

interface ArenaRefereeDeskProps {
  match: MatchView;
  busy: boolean;
  error: string | null;
  act: (path: string, body?: unknown) => Promise<boolean>;
}

export function ArenaRefereeDesk({ match, busy, error, act }: ArenaRefereeDeskProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState<MatchSchool | null>(null);
  const isStage = match.format === 'stage_final';
  const fighters = connectedSchools(match);
  const stagePlayers = match.players ?? [];
  const pending = match.questions?.find((question) => question.proposal) ?? null;
  const readyCount = isStage
    ? stagePlayers.filter((player) => player.connected !== false).length
    : fighters.length;
  const needed = isStage ? 5 : 2;
  const canRelease = (match.phase === 'live' || match.phase === 'sudden_death')
    && readyCount >= needed
    && !pending
    && (match.judged < match.question_count || match.phase === 'sudden_death' || Boolean(match.sudden_death));
  const awardTargets: Array<{ id: string; label: string }> = isStage
    ? stagePlayers.filter((player) => player.id).map((player) => ({ id: player.id!, label: `${player.pseudonym} · ${player.campus}` }))
    : (match.schools ?? []).filter((school) => school.id).map((school) => ({ id: school.id!, label: `${school.pseudonym} · ${school.campus}` }));

  const shareScreen = async () => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) return;
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      stream.getTracks().forEach((track) => {
        track.onended = () => stream.getTracks().forEach((item) => item.stop());
      });
    } catch {
      // Annulé par l’utilisateur ou non supporté.
    }
  };

  return (
    <div className="arena-live">
      <header className="arena-live-top">
        <button type="button" className="arena-live-back" onClick={() => navigate(Routes.ARENA)}>Arena</button>
        <div>
          <p className="arena-live-kicker">
            Arbitre · Animateur{match.phase === 'sudden_death' || match.sudden_death ? ' · mort subite' : ''}
            {match.manual_mode ? ' · mode manuel' : ''}
          </p>
          <h1>{match.label}</h1>
        </div>
        <span className="arena-live-count">{match.judged}/{match.question_count || (isStage ? 5 : 10)}</span>
      </header>

      <div className="arena-live-pips" aria-hidden="true">
        {Array.from({ length: Math.max(match.question_count || (isStage ? 5 : 10), match.judged + 1) }, (_, index) => (
          <span key={index} className={index < match.judged ? 'is-done' : index === match.judged ? 'is-now' : ''} />
        ))}
      </div>

      {isStage ? (
        <section className="arena-versus" aria-label="Finalistes">
          {stagePlayers.map((player) => (
            <article key={`${player.campus}-${player.pseudonym}`} className={`arena-fighter${player.connected === false ? ' is-waiting' : ''}`}>
              <strong>{player.pseudonym}</strong>
              <p>{player.campus}</p>
              <b>{player.score}</b>
            </article>
          ))}
        </section>
      ) : (
        <section className="arena-versus" aria-label="Joueurs connectés">
          {[0, 1].map((slot) => {
            const fighter = fighters[slot];
            if (!fighter) {
              return (
                <article key={slot} className="arena-fighter is-waiting">
                  <span className="arena-avatar is-ghost" />
                  <strong>En attente</strong>
                  <p>Établissement pas encore connecté</p>
                </article>
              );
            }
            return (
              <button key={`${fighter.campus}-${fighter.pseudonym}`} type="button" className="arena-fighter" onClick={() => setOpen(fighter)}>
                <Avatar school={fighter} />
                <strong>{fighter.pseudonym}</strong>
                <p>{fighter.campus}</p>
                <b key={fighter.score}>{fighter.score}</b>
              </button>
            );
          })}
        </section>
      )}

      <ArenaHostDesk match={match} busy={busy} error={error} act={act} embedded />

      {error ? <p className="arena-live-error">{error}</p> : null}

      {pending?.proposal ? (
        <section className="arena-call" key={`${pending.position}-${pending.proposal.option_id}`}>
          <p className="arena-live-kicker">{pending.proposal.reply ? 'Réplique' : 'Première réponse'} · question {pending.position}</p>
          <h2>{pending.text}</h2>
          <p className="arena-call-who">{pending.proposal.pseudonym} · {pending.proposal.campus}</p>
          <p className="arena-call-answer">{pending.proposal.option_id}. {pending.proposal.option_label}</p>
          {pending.correct_option_id ? <p className="arena-call-key">Réponse attendue : {pending.correct_option_id}</p> : null}
          <div className="arena-verdict">
            <button type="button" className="arena-verdict-btn is-true" disabled={busy} onClick={() => void act('ruling', { position: pending.position, decision: 'valid' })}>
              Vrai
            </button>
            <button type="button" className="arena-verdict-btn is-false" disabled={busy} onClick={() => void act('ruling', { position: pending.position, decision: 'invalid' })}>
              Faux
            </button>
          </div>
        </section>
      ) : (
        <section className="arena-call is-idle">
          <h2>
            {readyCount < needed
              ? `On attend ${needed} joueurs.`
              : match.phase === 'sudden_death' || match.sudden_death
                ? 'Mort subite : envoie une question de départage.'
                : 'Prêt à lancer la suite.'}
          </h2>
          <p>
            {match.phase === 'live' || match.phase === 'sudden_death'
              ? 'Les joueurs ne voient la question qu’après ton envoi.'
              : 'Le match démarre 5 minutes après l’ouverture du créneau, ou dès que tout le monde est connecté.'}
          </p>
          {isStage && match.tied && match.tied.length > 0 ? (
            <p>Départage : {match.tied.map((row) => row.pseudonym).join(', ')}.</p>
          ) : null}
          {isStage && match.podium && match.podium.length > 0 ? (
            <p>Top 3 : {match.podium.map((row) => `${row.place}. ${row.pseudonym}`).join(' · ')}.</p>
          ) : null}
        </section>
      )}

      <button type="button" className="arena-send" disabled={!canRelease || busy} onClick={() => void act('release')}>
        {match.phase === 'sudden_death' || match.sudden_death ? 'Envoyer la mort subite' : 'Envoyer la question suivante'}
      </button>

      <section className="arena-call is-idle" style={{ marginTop: '1rem' }}>
        <p className="arena-live-kicker">Live / secours</p>
        <div className="arena-verdict">
          <button type="button" className="arena-verdict-btn" disabled={busy} onClick={() => void shareScreen()}>
            Partager l’écran
          </button>
          <button
            type="button"
            className="arena-verdict-btn"
            disabled={busy}
            onClick={() => void act('manual-mode', { enabled: !match.manual_mode })}
          >
            {match.manual_mode ? 'Couper le mode manuel' : 'Mode manuel de secours'}
          </button>
        </div>
        {match.manual_mode ? (
          <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.75rem' }}>
            <p>Attribue un point sans buzz joueur :</p>
            {awardTargets.map((target) => (
              <button
                key={target.id}
                type="button"
                className="studio-btn is-secondary"
                disabled={busy}
                onClick={() => void act('manual-award', { user_id: target.id })}
              >
                Point pour {target.label}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {open ? <FighterModal school={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function Avatar({ school }: { school: MatchSchool | StagePlayerView }) {
  const letter = school.pseudonym.slice(0, 1).toUpperCase();
  if ('avatar_url' in school && school.avatar_url) return <img className="arena-avatar" src={school.avatar_url} alt="" />;
  return <span className="arena-avatar">{letter}</span>;
}

function FighterModal({ school, onClose }: { school: MatchSchool; onClose: () => void }) {
  return (
    <div className="arena-modal" role="dialog" aria-modal="true" aria-labelledby="arena-fighter-title">
      <button type="button" className="arena-modal-backdrop" aria-label="Fermer" onClick={onClose} />
      <article className="arena-modal-card">
        <Avatar school={school} />
        <h2 id="arena-fighter-title">{school.pseudonym}</h2>
        {school.full_name && school.full_name !== school.pseudonym ? <p>{school.full_name}</p> : null}
        <p className="arena-live-kicker">{school.campus}</p>
        <ul>
          <li><span>Niveau</span><strong>{school.level || 'Z0'}</strong></li>
          <li><span>Points</span><strong>{school.points ?? 0}</strong></li>
          <li><span>Quiz joués</span><strong>{school.quizzes_completed ?? 0}</strong></li>
          <li><span>Série</span><strong>{school.streak_days ?? 0} j</strong></li>
          <li><span>Score du match</span><strong>{school.score}</strong></li>
        </ul>
        <button type="button" className="arena-send" onClick={onClose}>Fermer</button>
      </article>
    </div>
  );
}
