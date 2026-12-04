import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@services/api/apiClient';

interface BracketSide {
  pseudonym: string;
  campus: string | null;
}

interface BracketMatch {
  code: string;
  poule: string | null;
  starts_at: string;
  home_label: string;
  away_label: string;
  home: BracketSide | null;
  away: BracketSide | null;
}

interface BracketRound {
  round: string;
  label: string;
  matches: BracketMatch[];
}

interface BracketView {
  starts_on: string;
  rule: string;
  rounds: BracketRound[];
}

function errorText(error: unknown): string {
  const status = error && typeof error === 'object' && 'response' in error
    ? (error as { response?: { status?: number } }).response?.status
    : 0;
  if (status === 404) return 'Le tableau s’affiche après la publication du Top 20 définitif.';
  const data = error && typeof error === 'object' && 'response' in error
    ? (error as { response?: { data?: { error?: string } } }).response?.data?.error
    : '';
  return data || 'Le tableau est indisponible.';
}

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Dakar',
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function sideName(label: string, player: BracketSide | null): string {
  if (!player) return label;
  return player.campus ? `${player.pseudonym}, ${player.campus}` : player.pseudonym;
}

export function ArenaPedigree() {
  const navigate = useNavigate();
  const [bracket, setBracket] = useState<BracketView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await apiClient.get<BracketView>('/arena/bracket');
        if (!cancelled) {
          setBracket(response.data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(errorText(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="studio-empty">{error}</p>;
  if (!bracket) return <p className="studio-empty">Chargement du tableau.</p>;

  return (
    <>
      <section className="studio-card">
        <h2>Finale campus</h2>
        <p className="studio-lead">{bracket.rule} Heure de Dakar. Samedi {bracket.starts_on}.</p>
      </section>
      {bracket.rounds.map((round) => (
        <section className="studio-card" key={round.round}>
          <h2>{round.label}</h2>
          <ul className="arena-missions">
            {round.matches.map((match) => {
              const isStage = match.code === 'stage-final' || round.round === 'stage_final';
              return (
                <li key={match.code} className="arena-mission">
                  <div className="arena-mission-top">
                    <time dateTime={match.starts_at}>{formatWhen(match.starts_at)}</time>
                    <span>{match.code}</span>
                  </div>
                  <strong>
                    {isStage
                      ? match.away_label || match.home_label
                      : `${sideName(match.home_label, match.home)} contre ${sideName(match.away_label, match.away)}`}
                  </strong>
                  {!isStage && !match.home && !match.away ? (
                    <p className="arena-reason">En attente du mélange des vainqueurs du tour précédent.</p>
                  ) : null}
                  <button
                    type="button"
                    className="studio-btn"
                    onClick={() => navigate(`/arena/bracket/${encodeURIComponent(match.code)}/live`)}
                  >
                    Ouvrir le live
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
