import { apiClient } from '@services/api/apiClient';

export interface MatchSchool {
  id?: string;
  pseudonym: string;
  full_name?: string | null;
  campus: string;
  avatar_url?: string | null;
  level?: string;
  points?: number;
  quizzes_completed?: number;
  streak_days?: number;
  score: number;
  mine: boolean;
  connected?: boolean;
}

export interface MatchQuestion {
  position: number;
  text: string;
  options?: Array<{ id: string; label: string }>;
  stage: string;
  can_answer?: boolean;
  released?: boolean;
  sudden_death?: boolean;
  proposal?: { pseudonym: string; campus: string; option_id: string; option_label: string; reply: boolean } | null;
  correct_option_id?: string | null;
}

export interface StagePlayerView {
  id?: string;
  pseudonym: string;
  campus: string;
  score: number;
  place: number | null;
  mine: boolean;
  connected?: boolean;
}

export interface MatchView {
  phase: string;
  opens_at: string;
  starts_at: string;
  label: string;
  referee: string;
  role: 'referee' | 'player' | 'animateur' | 'public';
  schools?: MatchSchool[];
  players?: StagePlayerView[];
  format?: 'stage_final' | string;
  podium?: Array<{ pseudonym: string; campus: string; score: number; place: number | null }> | null;
  tied?: Array<{ pseudonym: string; campus: string; score: number }>;
  judged: number;
  question_count: number;
  tie: boolean;
  sudden_death?: boolean;
  winner_campus: string | null;
  manual_mode?: boolean;
  enrolled?: boolean;
  present?: boolean;
  registered?: boolean;
  mine?: boolean;
  question?: MatchQuestion | null;
  questions?: MatchQuestion[];
  can_host?: boolean;
  host?: HostProjection | null;
}

export interface HostProjection {
  session_id: string;
  round_id: string;
  question_id: string | null;
  position: number;
  phase: string;
  sequence: number;
  remaining_ms: number | null;
  paused: boolean;
  accepted_count: number;
  my_option_id: string | null;
  correct_option_id: string | null;
  commands: string[];
}

export interface ArenaNextMeeting {
  when: string;
  label: string;
}

export interface ArenaMatchResult {
  label: string;
  tie: boolean;
  winner_campus: string | null;
  schools: MatchSchool[];
  refereeView: boolean;
  mineCampus: string | null;
  headline: string;
  message: string;
  next: ArenaNextMeeting | null;
}

export const ARENA_RESULT_KEY = 'quizz-arena-match-result';

export function errorText(error: unknown, fallback: string): string {
  const data = error && typeof error === 'object' && 'response' in error
    ? (error as { response?: { data?: { error?: string } } }).response?.data?.error
    : '';
  return data || fallback;
}

export function formatHour(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Dakar',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function connectedSchools(match: MatchView): MatchSchool[] {
  return (match.schools ?? []).filter((school) => school.connected !== false && school.pseudonym);
}

export function resultCopy(match: MatchView): { headline: string; message: string } {
  if (match.format === 'stage_final') {
    if (match.podium?.length) {
      return {
        headline: 'Podium prêt',
        message: match.podium.map((row) => `${row.place}. ${row.pseudonym}`).join(' · '),
      };
    }
    return { headline: 'Scène terminée', message: 'Le top 3 sera affiché dès que le départage est clos.' };
  }
  const mine = (match.schools ?? []).find((school) => school.mine);
  if (match.role === 'referee' || match.mine) {
    if (match.sudden_death && match.tie) {
      return { headline: 'Mort subite', message: 'Égalité après les questions. L’arbitre lance le départage.' };
    }
    if (match.tie) return { headline: 'Match nul', message: 'Les deux établissements ont le même nombre de bonnes réponses.' };
    return {
      headline: match.winner_campus ? `${match.winner_campus} l’emporte` : 'Match terminé',
      message: 'Le score du match est affiché ici.',
    };
  }
  if (match.tie) {
    return { headline: 'Match nul', message: 'Mort subite : le premier point tranche.' };
  }
  if (mine && match.winner_campus === mine.campus) {
    return { headline: 'Félicitations', message: 'Ton établissement remporte le match. Garde ce rythme.' };
  }
  return { headline: 'Belle bataille', message: 'Ton établissement revient plus fort au prochain rendez-vous.' };
}

export async function rememberResult(match: MatchView, current: { universe?: string; code?: string }) {
  const next = await nextMeeting(current);
  const copy = resultCopy(match);
  const schools = match.format === 'stage_final'
    ? (match.players ?? []).map((player) => ({
        pseudonym: player.pseudonym,
        campus: player.campus,
        score: player.score,
        mine: player.mine,
        connected: player.connected,
      }))
    : (match.schools ?? []);
  const payload: ArenaMatchResult = {
    label: match.label,
    tie: match.tie,
    winner_campus: match.winner_campus,
    schools,
    refereeView: match.role === 'referee',
    mineCampus: schools.find((school) => school.mine)?.campus ?? null,
    headline: copy.headline,
    message: copy.message,
    next,
  };
  sessionStorage.setItem(ARENA_RESULT_KEY, JSON.stringify(payload));
}

async function nextMeeting(current: { universe?: string; code?: string }): Promise<ArenaNextMeeting | null> {
  const [missions, duties] = await Promise.all([
    apiClient.get<{ missions: Array<{ universe: string; label: string; opens_at: string; state: string; accepts_answers?: boolean }> }>('/arena/missions').catch(() => null),
    apiClient.get<{ matches: Array<{ code: string; starts_at: string; home_label: string; away_label: string }> }>('/arena/bracket/mine').catch(() => null),
  ]);
  const upcoming: Array<ArenaNextMeeting & { sort: number }> = [];
  for (const mission of missions?.data.missions ?? []) {
    if (mission.universe === current.universe || mission.state !== 'upcoming') continue;
    upcoming.push({ when: mission.opens_at, label: mission.label, sort: minutesOf(mission.opens_at) });
  }
  const now = Date.now();
  for (const duty of duties?.data.matches ?? []) {
    if (duty.code === current.code) continue;
    const at = new Date(duty.starts_at).getTime();
    if (Number.isNaN(at) || at <= now) continue;
    upcoming.push({
      when: formatHour(duty.starts_at),
      label: `${duty.home_label} contre ${duty.away_label}`,
      sort: at,
    });
  }
  upcoming.sort((left, right) => left.sort - right.sort);
  const first = upcoming[0];
  return first ? { when: first.when, label: first.label } : null;
}

function minutesOf(value: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * 60 + Number(match[2]);
}
