import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Routes } from '@constants/Routes';
import { apiClient } from '@services/api/apiClient';
import { invalidateAuthMeCache } from '@services/auth/authMeRepository';
import { useAuthStore } from '@stores/authStore';
import { ARENA_RESULT_KEY, type ArenaMatchResult } from './arenaMatchModel';
import { ArenaPedigree } from './ArenaPedigree';
import { FALLBACK_ARENA_PAGE_CONTENT, fillTemplate, type ArenaPageContent } from './arenaPageContent';

type Campus = { id: string; code: string; name: string; role: string };
type Edition = {
  edition_key: string;
  timezone: string;
  schedule: {
    daily_open_hours: string[];
    weekday_closes_at: string;
    friday_appeal_until: string;
  };
  page_content?: ArenaPageContent;
  periods: { label: string; starts_on: string; ends_on: string; campus: { name: string } | null }[];
  campuses: Campus[];
};
type Registration = {
  status: string;
  document_status: string;
  document_submitted?: boolean;
  document_note?: string | null;
  campus: { id: string; name: string };
} | null;
type Visibility = {
  digital_public: string[];
  restricted: string[];
  recipients: string;
  partner_lead: string;
};
type PublicParticipant = {
  user_id: string;
  pseudonym: string;
  campus: { name: string };
  score: number;
  rank: number;
};
type MissionBoard = {
  timezone: string;
  phase: string;
  missions: Array<{ universe: string; label: string; opens_at: string; closes_at: string; state: string; accepts_answers: boolean; reason: string; refereed?: boolean; mine?: boolean }>;
  tie_break: { window_open: boolean; reopens_missions: boolean; can_enter: boolean };
  finals?: { open: boolean; reason: string };
};

type Finalist = { rank: number; pseudonym: string; campus: string; score: number; correct_time_ms?: number };
type FinalistsPayload = { period_id: string; published_at: string; finalists: Finalist[] } | null;
type ArenaTab = 'inscription' | 'classement' | 'finalistes' | 'missions' | 'calendrier' | 'pedigree';

const ARENA_TABS: readonly ArenaTab[] = [
  'inscription',
  'classement',
  'finalistes',
  'missions',
  'calendrier',
  'pedigree',
];

function parseArenaTab(value: string | null): ArenaTab | null {
  if (!value) return null;
  return ARENA_TABS.includes(value as ArenaTab) ? (value as ArenaTab) : null;
}

function formatSlotTime(value: string): string {
  if (/^\d{2}:\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Dakar',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

export function ArenaPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const token = useAuthStore((s) => s.token);
  const [edition, setEdition] = useState<Edition | null>(null);
  const [registration, setRegistration] = useState<Registration>(null);
  const [visibility, setVisibility] = useState<Visibility | null>(null);
  const [partnerConsentAt, setPartnerConsentAt] = useState<string | null>(null);
  const [participants, setParticipants] = useState<PublicParticipant[]>([]);
  const [missions, setMissions] = useState<MissionBoard | null>(null);
  const [consentBusy, setConsentBusy] = useState(false);
  const [campusId, setCampusId] = useState('');
  const [documentRef, setDocumentRef] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<ArenaTab>(() => parseArenaTab(searchParams.get('tab')) ?? 'inscription');
  const [result, setResult] = useState<ArenaMatchResult | null>(null);
  const [bracketDuties, setBracketDuties] = useState<Array<{ code: string; starts_at: string; home_label: string; away_label: string; mine: boolean }>>([]);
  const [finalists, setFinalists] = useState<FinalistsPayload>(null);
  const [finalistsNote, setFinalistsNote] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromQuery = parseArenaTab(searchParams.get('tab'));
    if (fromQuery && fromQuery !== tab) setTab(fromQuery);
  }, [searchParams, tab]);

  useEffect(() => {
    const raw = sessionStorage.getItem(ARENA_RESULT_KEY);
    if (!raw) return;
    try {
      setResult(JSON.parse(raw) as ArenaMatchResult);
      setTab('missions');
      setSearchParams({ tab: 'missions' }, { replace: true });
    } catch {
      sessionStorage.removeItem(ARENA_RESULT_KEY);
    }
  }, [setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [editionRes, mineRes, boardRes, missionRes, bracketRes, finalistsRes] = await Promise.all([
          apiClient.get<Edition>('/arena/edition'),
          apiClient.get<{ registration: Registration; visibility?: Visibility; partner_consent_at?: string | null }>('/arena/me'),
          apiClient.get<{ participants: PublicParticipant[] }>('/arena/participants'),
          // QZ-247 : ne plus avaler silencieusement l’échec du board (sinon empty faux).
          apiClient.get<MissionBoard>('/arena/missions'),
          apiClient.get<{ matches: Array<{ code: string; starts_at: string; home_label: string; away_label: string; mine: boolean }> }>('/arena/bracket/mine').catch(() => null),
          apiClient.get<{ period_id: string; published_at: string; finalists: Finalist[] }>('/arena/finalists').catch((err) => err),
        ]);
        if (cancelled) return;
        setEdition(editionRes.data);
        setRegistration(mineRes.data.registration);
        setVisibility(mineRes.data.visibility ?? null);
        setPartnerConsentAt(mineRes.data.partner_consent_at ?? null);
        setParticipants(boardRes.data.participants ?? []);
        setMissions(missionRes.data);
        setBracketDuties(bracketRes?.data.matches ?? []);
        if (finalistsRes && typeof finalistsRes === 'object' && 'data' in finalistsRes) {
          setFinalists(finalistsRes.data);
          setFinalistsNote(null);
        } else {
          setFinalists(null);
          const note = finalistsRes && typeof finalistsRes === 'object' && 'response' in finalistsRes
            ? (finalistsRes as { response?: { data?: { error?: string } } }).response?.data?.error
            : null;
          setFinalistsNote(note || null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Impossible de charger Arena.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const content = edition?.page_content ?? FALLBACK_ARENA_PAGE_CONTENT;

  const onRegister = async () => {
    if (!campusId || registration) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiClient.post<{ registration: Registration }>('/arena/register', { campus_id: campusId });
      setRegistration(res.data.registration);
      await invalidateAuthMeCache();
    } catch (err) {
      const data = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : '';
      setError(data || 'Inscription impossible.');
    } finally {
      setBusy(false);
    }
  };

  const onSubmitDocument = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiClient.post<{ registration: Registration }>('/arena/me/document', { reference: documentRef });
      setRegistration(res.data.registration);
      setDocumentRef('');
    } catch (err) {
      const data = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : '';
      setError(data || 'Le justificatif n’a pas été enregistré.');
    } finally {
      setBusy(false);
    }
  };

  const onPartnerConsent = async () => {
    setConsentBusy(true);
    setError(null);
    try {
      const res = await apiClient.post<{ partner_consent_at: string }>('/arena/me/partner-consent', { accepted: true });
      setPartnerConsentAt(res.data.partner_consent_at);
    } catch (err) {
      const data = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : '';
      setError(data || 'Le consentement partenaire n’a pas été enregistré.');
    } finally {
      setConsentBusy(false);
    }
  };

  const documentCopy = !registration
    ? null
    : registration.document_status === 'accepted'
      ? content.inscription.document_accepted
      : registration.document_status === 'rejected'
        ? `${content.inscription.document_rejected}${registration.document_note ? ` ${registration.document_note}` : ''}`
        : registration.document_submitted
          ? content.inscription.document_pending
          : content.inscription.document_required;

  const selectTab = (next: ArenaTab) => {
    setTab(next);
    setSearchParams(next === 'inscription' ? {} : { tab: next }, { replace: true });
    window.requestAnimationFrame(() => {
      pageRef.current?.scrollIntoView({ block: 'start' });
    });
  };

  /** QZ-246 — mission digitale = quiz individuel (/attempt), sans catalogue ni salle de duel. */
  const playMissionQuiz = (universe: string) => {
    setError(null);
    navigate(`/arena/missions/${encodeURIComponent(universe)}/play`);
  };

  return (
    <div className="studio-page" ref={pageRef}>
      <div className="studio-chrome">
        <header className="studio-top">
          <button type="button" className="studio-back" onClick={() => navigate(Routes.HOME)}>
            Retour à l’accueil
          </button>
          <h1>{content.hero_title}</h1>
          <p>{content.intro}</p>
        </header>
        <div className="studio-tabs" role="tablist" aria-label="Sections Arena">
          {([
            ['inscription', content.tab_labels.inscription],
            ['classement', content.tab_labels.classement],
            ['finalistes', content.tab_labels.finalistes],
            ['missions', content.tab_labels.missions],
            ['calendrier', content.tab_labels.calendrier],
            ['pedigree', content.tab_labels.pedigree],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`arena-tab-${id}`}
              aria-selected={tab === id}
              aria-controls="arena-panel"
              onClick={() => selectTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {result ? (
        <section className={`arena-result ${result.tie || result.refereeView ? '' : result.winner_campus === result.mineCampus ? 'is-win' : 'is-lose'}`}>
          <p className="arena-live-kicker">{result.label}</p>
          <h2>{result.headline}</h2>
          <p>{result.message}</p>
          <div className="arena-result-scores">
            {result.schools.map((school) => (
              <article key={`${school.campus}-${school.pseudonym}`}>
                <strong>{school.campus || school.pseudonym}</strong>
                <span>{school.pseudonym}{school.mine ? ' · toi' : ''}</span>
                <b>{school.score}</b>
              </article>
            ))}
          </div>
          <p>{result.next ? `Prochaine rencontre : ${result.next.label}, à ${result.next.when}.` : 'Rendez-vous au prochain tirage.'}</p>
          <button
            type="button"
            className="studio-btn"
            onClick={() => {
              sessionStorage.removeItem(ARENA_RESULT_KEY);
              setResult(null);
            }}
          >
            Continuer
          </button>
        </section>
      ) : null}

      <div className="studio-panel" role="tabpanel" id="arena-panel" aria-labelledby={`arena-tab-${tab}`}>
        {tab === 'inscription' ? (
          <>
            <section className="studio-card">
              <h2>{content.inscription.title}</h2>
              {registration ? (
                <>
                  <p className="studio-lead">Campus {registration.campus.name}.</p>
                  <p className={`studio-status is-${registration.document_status}`}>{documentCopy}</p>
                  {registration.document_status !== 'accepted' ? (
                    <label className="studio-field">
                      Référence du justificatif
                      <input
                        value={documentRef}
                        minLength={8}
                        maxLength={500}
                        onChange={(event) => setDocumentRef(event.target.value)}
                        placeholder="8 à 500 caractères"
                      />
                      <span className="studio-hint">Entre 8 et 500 caractères.</span>
                      <button type="button" className="studio-btn is-secondary" disabled={busy || documentRef.trim().length < 8} onClick={() => void onSubmitDocument()}>
                        Déposer le justificatif
                      </button>
                    </label>
                  ) : null}
                </>
              ) : (
                <>
                  <p className="studio-lead">{content.inscription.lead}</p>
                  <label className="studio-field">
                    Campus
                    <select value={campusId} onChange={(event) => setCampusId(event.target.value)}>
                      <option value="">Choisir</option>
                      {(edition?.campuses ?? []).map((campus) => (
                        <option key={campus.id} value={campus.id}>
                          {campus.name}
                          {campus.role === 'backup' ? ' (secours)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="button" className="studio-btn" disabled={!campusId || busy || Boolean(registration)} onClick={() => void onRegister()}>
                    Confirmer l’inscription
                  </button>
                </>
              )}
              {error ? <p className="studio-error" role="alert">{error}</p> : null}
            </section>

            {registration ? (
              <section className="studio-card">
                <h2>{content.inscription.partner_title}</h2>
                {partnerConsentAt ? (
                  <p className="studio-lead">{content.inscription.partner_done}</p>
                ) : (
                  <>
                    <p className="studio-lead">{content.inscription.partner_lead}</p>
                    <button type="button" className="studio-btn is-secondary" disabled={consentBusy} onClick={() => void onPartnerConsent()}>
                      {content.inscription.partner_cta}
                    </button>
                  </>
                )}
              </section>
            ) : null}

            {visibility ? (
              <section className="studio-card studio-note">
                <h2>{content.inscription.visibility_title}</h2>
                <p>
                  Le classement digital affiche {visibility.digital_public.join(', ')}. Restent privés : {visibility.restricted.join(', ')}. {visibility.recipients}
                </p>
              </section>
            ) : null}
          </>
        ) : null}

        {tab === 'classement' ? (
          <section className="studio-card">
            <h2>{content.classement.title}</h2>
            <p className="studio-lead">{content.classement.lead}</p>
            {missions?.phase === 'friday_appeal' || missions?.phase === 'friday_closed' ? (
              <p className="studio-callout">{content.classement.friday_callout}</p>
            ) : null}
            {participants.length === 0 ? <p className="studio-empty">{content.classement.empty}</p> : null}
            <ol className="arena-board">
              {participants.map((row) => (
                <li key={row.user_id}>
                  <span className="arena-rank">#{row.rank}</span>
                  <span className="arena-name">{row.pseudonym}</span>
                  <span className="arena-campus">{row.campus.name}</span>
                  <span className="arena-score">{row.score}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {tab === 'finalistes' ? (
          <section className="studio-card">
            <h2>{content.finalistes.title}</h2>
            {finalists ? (
              <>
                <p className="studio-lead">
                  Publié le{' '}
                  {new Intl.DateTimeFormat('fr-FR', {
                    timeZone: edition?.timezone || 'Africa/Dakar',
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(finalists.published_at))}
                  . {content.finalistes.hat_copy}
                </p>
                <ol className="arena-board">
                  {finalists.finalists.map((row) => (
                    <li key={`${row.rank}-${row.pseudonym}`}>
                      <span className="arena-rank">#{row.rank}</span>
                      <span className="arena-name">{row.pseudonym}</span>
                      <span className="arena-campus">{row.campus}</span>
                      <span className="arena-score">{row.score}</span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="studio-empty">{finalistsNote ?? content.finalistes.empty_note}</p>
            )}
          </section>
        ) : null}

        {tab === 'missions' ? (
          <section className="studio-card">
            <h2>{content.missions.title}</h2>
            {missions ? (
              <>
                <p className="studio-lead">{content.phase_labels[missions.phase] ?? missions.phase}. Heure de {missions.timezone}.</p>
                {missions.phase === 'friday_appeal' || missions.phase === 'friday_closed' ? (
                  <p className="studio-callout">{content.missions.friday_callout}</p>
                ) : null}
                {missions.finals ? <p className="studio-callout">{missions.finals.reason}</p> : null}
                {missions.tie_break.window_open ? (
                  <p className="studio-callout">
                    {missions.tie_break.can_enter
                      ? content.missions.tie_break_mine
                      : content.missions.tie_break_other}
                  </p>
                ) : null}
                {missions.phase === 'campus_finals' ? (
                  <>
                    <h3>{content.missions.live_section_title}</h3>
                    {bracketDuties.length === 0 ? (
                      <p className="studio-empty">{content.missions.live_empty}</p>
                    ) : (
                      <ul className="arena-missions">
                        {bracketDuties.map((duty) => (
                          <li key={duty.code} className="arena-mission">
                            <div className="arena-mission-top">
                              <time dateTime={duty.starts_at}>{formatSlotTime(duty.starts_at)}</time>
                              <span>{duty.code}</span>
                            </div>
                            <strong>{duty.home_label} contre {duty.away_label}</strong>
                            <button type="button" className="studio-btn" onClick={() => navigate(`/arena/bracket/${encodeURIComponent(duty.code)}/live`)}>
                              {duty.mine ? 'Ouvrir l’arbitrage' : 'Ouvrir le match'}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : null}
                {missions.phase !== 'campus_finals' ? (
                  <>
                    <h3>{content.missions.quiz_section_title}</h3>
                    <ul className="arena-missions">
                      {missions.missions.map((mission) => (
                        <li key={mission.universe} className={`arena-mission is-${mission.state}`}>
                          <div className="arena-mission-top">
                            <time dateTime={mission.opens_at}>{formatSlotTime(mission.opens_at)}</time>
                            <span>{content.mission_state_labels[mission.state] ?? mission.state}</span>
                          </div>
                          <strong>{mission.label}</strong>
                          <p>{mission.universe}</p>
                          {mission.accepts_answers ? (
                            <button type="button" className="studio-btn" onClick={() => playMissionQuiz(mission.universe)}>
                              Jouer la mission
                            </button>
                          ) : (
                            <p className="arena-reason">{mission.reason}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                    {error ? <p className="studio-error" role="alert">{error}</p> : null}
                  </>
                ) : null}
              </>
            ) : (
              <p className="studio-empty">{content.missions.empty}</p>
            )}
          </section>
        ) : null}

        {tab === 'pedigree' ? <ArenaPedigree /> : null}

        {tab === 'calendrier' ? (
          <section className="studio-card">
            <h2>{content.calendrier.title}</h2>
            {edition?.schedule ? (
              <>
                <p className="studio-lead">Fuseau {edition.timezone}.</p>
                <ul className="arena-hours">
                  {edition.schedule.daily_open_hours.map((hour) => (
                    <li key={hour}>{hour}</li>
                  ))}
                </ul>
                <p>
                  {fillTemplate(content.calendrier.weekday_line, {
                    closes_at: edition.schedule.weekday_closes_at,
                  })}
                </p>
                <p>
                  {fillTemplate(content.calendrier.friday_line, {
                    appeal_until: edition.schedule.friday_appeal_until,
                  })}
                </p>
                <p>{content.calendrier.saturday_line}</p>
                {content.calendar_note ? <p className="studio-callout">{content.calendar_note}</p> : null}
              </>
            ) : null}
            <ul className="arena-periods">
              {(edition?.periods ?? []).map((period) => (
                <li key={period.label}>
                  <strong>{period.label}</strong>
                  <span>{period.starts_on} → {period.ends_on}{period.campus ? ` · ${period.campus.name}` : ''}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
