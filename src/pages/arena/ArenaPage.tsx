import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Routes } from '@constants/Routes';
import { apiClient } from '@services/api/apiClient';
import { invalidateAuthMeCache } from '@services/auth/authMeRepository';
import { useAuthStore } from '@stores/authStore';
import { ARENA_RESULT_KEY, type ArenaMatchResult } from './arenaMatchModel';
import { ArenaCalendar } from './ArenaCalendar';
import { ArenaJourney } from './ArenaJourney';
import { ArenaMark } from './ArenaMark';
import { ArenaRules } from './ArenaRules';
import { campusColor } from './arenaVisuals';
import { FALLBACK_ARENA_PAGE_CONTENT, type ArenaPageContent } from './arenaPageContent';
import './arena-experience.css';

type Campus = {
  id: string;
  code: string;
  name: string;
  acronym?: string;
  logo_url?: string | null;
  city?: string | null;
  wave?: number | null;
  finale_at?: string | null;
  finale_place?: string | null;
  role: string;
};
type EditionSettings = {
  require_regulation_consent?: boolean;
  allow_player_campus_change?: boolean;
  mission_requires_accepted_doc?: boolean;
};
type OpenEdition = {
  edition_key: string;
  title: string;
  starts_on: string | null;
  ends_on: string | null;
  campuses: Campus[];
};
type Edition = {
  access?: 'guest' | 'registered';
  edition_key: string | null;
  title?: string | null;
  starts_on?: string | null;
  ends_on?: string | null;
  within_window?: boolean;
  open_editions?: OpenEdition[];
  timezone: string;
  schedule: {
    daily_open_hours: string[];
    weekday_closes_at: string;
    friday_appeal_until: string;
  };
  settings?: EditionSettings;
  page_content?: ArenaPageContent;
  periods: { label: string; starts_on: string; ends_on: string; sort_order?: number; kind?: string; campus: { name: string } | null }[];
  campuses: Campus[];
};
type Registration = {
  status: string;
  document_status: string;
  document_submitted?: boolean;
  student_number?: string | null;
  document_note?: string | null;
  regulation_consented?: boolean;
  campus: { id: string; name: string; acronym?: string; logo_url?: string | null };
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
  campus: { id?: string; name: string; acronym?: string | null; logo_url?: string | null };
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

function GeneralStanding({ participants }: { participants: PublicParticipant[] }) {
  return (
    <>
      <h2>Classement général</h2>
      <p className="studio-lead">Tous les campus. Cette liste ne devient pas le Top 20 qualifié d’un campus.</p>
      {participants.length === 0 ? <p className="studio-empty">Aucun participant pour le moment.</p> : null}
      <ol className="arena-board">
        {participants.map((row) => (
          <li key={row.user_id}>
            <span className="arena-rank">#{row.rank}</span>
            <span className="arena-person">
              <span>
                <strong>{row.pseudonym}</strong>
                <span>{row.campus.name}</span>
              </span>
            </span>
            <span className="arena-score">{row.score}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

function GeneralRanking({ note, ranking }: { note: string | null; ranking: FinalistsPayload }) {
  return (
    <div className="arena-general">
      <h2>Général</h2>
      <p className="studio-lead">Sans campus affilié, seul le classement général est visible.</p>
      {ranking?.format === 'general' && ranking.finalists.length > 0 ? (
        <ol className="arena-board">
          {ranking.finalists.map((row) => (
            <li key={`${row.rank}-${row.pseudonym}`}>
              <span className="arena-rank">#{row.rank}</span>
              <span className="arena-person">
                <span>
                  <strong>{row.pseudonym}</strong>
                  <span>{row.campus}</span>
                </span>
              </span>
              <span className="arena-score">{row.score}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p>{note ?? 'Le classement général n’est pas encore publié.'}</p>
      )}
    </div>
  );
}

function campusMeta(campus: Campus): string {
  return [campus.acronym || campus.code, campus.city, campus.wave ? `Vague ${campus.wave}` : null, campus.role === 'backup' ? 'Remplaçant' : null]
    .filter(Boolean)
    .join(' · ');
}

function CampusPick({
  campuses,
  campusId,
  onPick,
}: {
  campuses: Campus[];
  campusId: string;
  onPick: (id: string) => void;
}) {
  return (
    <div className="arena-pick" role="radiogroup" aria-label="Campus">
      {campuses.map((campus, index) => {
        const selected = campusId === campus.id;
        const mark = (campus.acronym || campus.code || campus.name).slice(0, 3).toUpperCase();
        return (
          <button
            key={campus.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`arena-pick-card${selected ? ' is-on' : ''}`}
            onClick={() => onPick(campus.id)}
          >
            <span className="arena-pick-logo" style={campus.logo_url ? undefined : { background: campusColor(index) }}>
              {campus.logo_url ? <img src={campus.logo_url} alt="" /> : <span>{mark}</span>}
            </span>
            <span className="arena-pick-copy">
              <strong>{campus.name}</strong>
              {campusMeta(campus) ? <small>{campusMeta(campus)}</small> : null}
            </span>
            <span className="arena-pick-check" aria-hidden="true">{selected ? '✓' : ''}</span>
          </button>
        );
      })}
    </div>
  );
}

function RegulationConsent({
  checked,
  onChange,
  onRead,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  onRead: () => void;
}) {
  return (
    <div className="arena-consent">
      <label className="studio-check">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        J’accepte le règlement Arena.
      </label>
      <button type="button" className="arena-rules-link" onClick={onRead}>
        Consulter le règlement
      </button>
    </div>
  );
}

type Finalist = { rank: number; pseudonym: string; campus: string; score: number; correct_time_ms?: number };
type FinalistCampus = { id: string; name: string; acronym: string; logo_url: string | null };
type FinalistsPayload = {
  period_id: string;
  published_at: string;
  status?: 'provisional' | 'definitive';
  appeal_until?: string | null;
  format?: 'by_campus' | 'general' | 'single';
  selected_campus?: FinalistCampus | null;
  campuses?: FinalistCampus[];
  finalists: Finalist[];
} | null;
type CampusCupPayload = {
  formula_label: string;
  published?: boolean;
  co_champions?: string[];
  standings: Array<{
    rank: number;
    campus_id: string;
    campus_name: string;
    score: number;
    sum_cw?: number;
    progress?: number;
    digital_100?: number;
    live_100?: number;
    display_2dp?: string;
  }>;
  representatives?: Array<{
    campus_id: string;
    campus_name: string;
    players: Array<{
      user_id: string;
      pseudonym: string;
      cw_points: number | null;
      correct_time_ms: number | null;
      best_stage: string | null;
      stage_points: number | null;
    }>;
  }>;
};
type GrandeFinalePayload = {
  selection_label: string;
  published?: boolean;
  published_at?: string | null;
  roster_count: number;
  finalists: Array<{
    rank: number;
    user_id: string;
    pseudonym: string;
    campus: string;
    score: number;
    mode?: 'campus' | 'wildcard';
  }>;
  structure: Array<{ round: string; label: string; detail: string }>;
};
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
  const [regulationConsent, setRegulationConsent] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [meSettings, setMeSettings] = useState<EditionSettings | null>(null);
  const [documentRef, setDocumentRef] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<ArenaTab>(() => parseArenaTab(searchParams.get('tab')) ?? 'inscription');
  const [result, setResult] = useState<ArenaMatchResult | null>(null);
  const [bracketDuties, setBracketDuties] = useState<Array<{ code: string; starts_at: string; home_label: string; away_label: string; mine: boolean }>>([]);
  const [finalists, setFinalists] = useState<FinalistsPayload>(null);
  const [finalistsNote, setFinalistsNote] = useState<string | null>(null);
  const [finalistCampusId, setFinalistCampusId] = useState<string | null>(null);
  const [rankingScope, setRankingScope] = useState<'campus' | 'general'>('campus');
  const [generalRanking, setGeneralRanking] = useState<FinalistsPayload>(null);
  const [generalNote, setGeneralNote] = useState<string | null>(null);
  const [campusCup, setCampusCup] = useState<CampusCupPayload | null>(null);
  const [grandeFinale, setGrandeFinale] = useState<GrandeFinalePayload | null>(null);
  const [openEditions, setOpenEditions] = useState<OpenEdition[]>([]);
  const [chosenKey, setChosenKey] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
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
        const [editionRes, mineRes] = await Promise.all([
          apiClient.get<Edition>('/arena/edition'),
          apiClient.get<{
            registration: Registration;
            visibility?: Visibility;
            partner_consent_at?: string | null;
            settings?: EditionSettings;
            open_editions?: OpenEdition[];
          }>('/arena/me'),
        ]);
        if (cancelled) return;
        const catalog = editionRes.data.open_editions ?? mineRes.data.open_editions ?? [];
        if (editionRes.data.access !== 'registered') {
          setEdition(editionRes.data);
          setOpenEditions(catalog);
          setChosenKey((current) => current || catalog[0]?.edition_key || '');
          setRegistration(null);
          setParticipants([]);
          setMissions(null);
          setFinalists(null);
          setRankingScope('general');
          const generalRes = await apiClient.get<NonNullable<FinalistsPayload>>('/arena/finalists').catch((err) => err);
          if (!cancelled && generalRes && typeof generalRes === 'object' && 'data' in generalRes && generalRes.data.format === 'general') {
            setGeneralRanking(generalRes.data);
            setGeneralNote(null);
          } else if (!cancelled) {
            setGeneralRanking(null);
            setGeneralNote('Le classement général n’est pas encore publié. Sans campus, aucun Top 20 de campus ne s’affiche.');
          }
          return;
        }
        const [boardRes, missionRes, bracketRes, cupRes, finaleRes] = await Promise.all([
          apiClient.get<{ participants: PublicParticipant[] }>('/arena/participants'),
          // QZ-247 : ne plus avaler silencieusement l’échec du board (sinon empty faux).
          apiClient.get<MissionBoard>('/arena/missions'),
          apiClient.get<{ matches: Array<{ code: string; starts_at: string; home_label: string; away_label: string; mine: boolean }> }>('/arena/bracket/mine').catch(() => null),
          apiClient.get<CampusCupPayload>('/arena/campus-cup').catch(() => null),
          apiClient.get<GrandeFinalePayload>('/arena/grande-finale').catch(() => null),
        ]);
        if (cancelled) return;
        const mineCampusId = mineRes.data.registration?.campus?.id;
        const finalistsRes = await apiClient
          .get<NonNullable<FinalistsPayload>>('/arena/finalists', { params: mineCampusId ? { campus_id: mineCampusId } : undefined })
          .catch((err) => err);
        if (cancelled) return;
        setEdition(editionRes.data);
        setRegistration(mineRes.data.registration);
        setVisibility(mineRes.data.visibility ?? null);
        setPartnerConsentAt(mineRes.data.partner_consent_at ?? null);
        setMeSettings(mineRes.data.settings ?? null);
        setParticipants(boardRes.data.participants ?? []);
        setMissions(missionRes.data);
        setBracketDuties(bracketRes?.data.matches ?? []);
        setCampusCup(cupRes?.data ?? null);
        setGrandeFinale(finaleRes?.data ?? null);
        if (finalistsRes && typeof finalistsRes === 'object' && 'data' in finalistsRes) {
          setFinalists(finalistsRes.data);
          setFinalistCampusId(finalistsRes.data.selected_campus?.id ?? mineCampusId ?? null);
        setRankingScope(mineCampusId ? 'campus' : 'general');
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
  }, [token, reloadKey]);

  const content = edition?.page_content ?? FALLBACK_ARENA_PAGE_CONTENT;

  const requireRegulationConsent =
    meSettings?.require_regulation_consent ?? edition?.settings?.require_regulation_consent ?? true;

  const onRegister = async () => {
    if (!campusId || registration) return;
    if (requireRegulationConsent && !regulationConsent) {
      setError('Le consentement au règlement Arena est obligatoire.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiClient.post<{ registration: Registration }>('/arena/register', {
        campus_id: campusId,
        edition_key: chosenKey || edition?.edition_key || undefined,
        regulation_consent: requireRegulationConsent ? true : undefined,
      });
      setRegistration(res.data.registration);
      await invalidateAuthMeCache();
      setReloadKey((value) => value + 1);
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
      setError(data || 'Le numéro étudiant n’a pas été enregistré.');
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

  const chosen = openEditions.find((item) => item.edition_key === chosenKey) ?? openEditions[0];
  if (edition && edition.access !== 'registered') {
    return (
      <div className="studio-page" ref={pageRef}>
        <div className="studio-chrome">
          <header className="studio-top">
            <button type="button" className="studio-back" onClick={() => navigate(Routes.HOME)}>Retour à l’accueil</button>
            <h1>{content.hero_title}</h1>
            <p>Une édition Arena s’ouvre et se ferme à des dates précises. Le parcours n’est accessible qu’après inscription.</p>
          </header>
        </div>
        <div className="studio-panel">
          <section className="studio-card">
            <h2>Éditions ouvertes</h2>
            {openEditions.length === 0 ? <p className="studio-lead">Aucune édition n’est ouverte pour le moment.</p> : null}
            <div className="arena-finalist-switch">
              {openEditions.map((item) => (
                <button key={item.edition_key} type="button" className={item.edition_key === chosen?.edition_key ? 'is-on' : ''} onClick={() => { setChosenKey(item.edition_key); setCampusId(''); }}>
                  {item.title}
                  <small>{item.starts_on} → {item.ends_on}</small>
                </button>
              ))}
            </div>
            {chosen ? (
              <form onSubmit={(event) => { event.preventDefault(); void onRegister(); }}>
                <p className="studio-lead">Choisis ton campus pour {chosen.title}.</p>
                <CampusPick campuses={chosen.campuses} campusId={campusId} onPick={setCampusId} />
                {requireRegulationConsent ? (
                  <RegulationConsent
                    checked={regulationConsent}
                    onChange={setRegulationConsent}
                    onRead={() => setRulesOpen(true)}
                  />
                ) : null}
                {error ? <p className="studio-error">{error}</p> : null}
                <button type="submit" className="studio-btn" disabled={busy || !campusId || (requireRegulationConsent && !regulationConsent)}>Confirmer l’inscription</button>
                <GeneralRanking note={generalNote} ranking={generalRanking} />
                <ArenaRules open={rulesOpen} onClose={() => setRulesOpen(false)} />
              </form>
            ) : null}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="studio-page" ref={pageRef}>
      <div className="studio-chrome">
        <header className="studio-top">
          <button type="button" className="studio-back" onClick={() => navigate(Routes.HOME)}>
            Retour à l’accueil
          </button>
          <h1>{content.hero_title}</h1>
          <p>{edition?.within_window === false ? `Ton édition ${edition.title || ''} court du ${edition.starts_on} au ${edition.ends_on}.` : content.intro}</p>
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
                      Numéro étudiant
                      <input
                        value={documentRef}
                        minLength={6}
                        maxLength={32}
                        autoCapitalize="characters"
                        onChange={(event) => setDocumentRef(event.target.value)}
                        placeholder="Ex. 20220AYK4"
                      />
                      <span className="studio-hint">6 à 32 caractères alphanumériques. Aucune carte à uploader.</span>
                      <button type="button" className="studio-btn is-secondary" disabled={busy || documentRef.trim().length < 6} onClick={() => void onSubmitDocument()}>
                        Envoyer le numéro étudiant
                      </button>
                    </label>
                  ) : null}
                </>
              ) : (
                <>
                  <p className="studio-lead">{content.inscription.lead}</p>
                  <CampusPick campuses={edition?.campuses ?? []} campusId={campusId} onPick={setCampusId} />
                  {requireRegulationConsent ? (
                    <RegulationConsent
                      checked={regulationConsent}
                      onChange={setRegulationConsent}
                      onRead={() => setRulesOpen(true)}
                    />
                  ) : null}
                  <ArenaRules open={rulesOpen} onClose={() => setRulesOpen(false)} />
                  <button
                    type="button"
                    className="studio-btn"
                    disabled={
                      !campusId ||
                      busy ||
                      Boolean(registration) ||
                      (requireRegulationConsent && !regulationConsent)
                    }
                    onClick={() => void onRegister()}
                  >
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
            <h2>Classement général</h2>
            <p className="studio-lead">Tous les campus. Cette liste ne devient pas le Top 20 qualifié d’un campus.</p>
            {missions?.phase === 'friday_appeal' || missions?.phase === 'friday_closed' ? (
              <p className="studio-callout">{content.classement.friday_callout}</p>
            ) : null}
            {participants.length === 0 ? <p className="studio-empty">{content.classement.empty}</p> : null}
            <ol className="arena-board">
              {participants.map((row) => {
                const known = (edition?.campuses ?? []).find((campus) => campus.id === row.campus.id || campus.name === row.campus.name);
                const logo = row.campus.logo_url ?? known?.logo_url;
                const acronym = row.campus.acronym ?? known?.acronym;
                const color = campusColor(Math.max(0, (edition?.campuses ?? []).findIndex((campus) => campus.id === (row.campus.id ?? known?.id))));
                return (
                  <li key={row.user_id}>
                    <span className="arena-rank">#{row.rank}</span>
                    <span className="arena-person">
                      <ArenaMark name={row.campus.name} acronym={acronym} logoUrl={logo} color={color} />
                      <span>
                        <strong>{row.pseudonym}</strong>
                        <span>{row.campus.name}</span>
                      </span>
                    </span>
                    <span className="arena-score">{row.score}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        {tab === 'finalistes' ? (
          <section className="studio-card">
            <div className="arena-scope" role="tablist" aria-label="Classement Arena">
              <button type="button" role="tab" aria-selected={rankingScope === 'campus'} className={rankingScope === 'campus' ? 'is-on' : ''} disabled={!registration?.campus.id} onClick={() => setRankingScope('campus')}>
                Mon campus
              </button>
              <button type="button" role="tab" aria-selected={rankingScope === 'general'} className={rankingScope === 'general' ? 'is-on' : ''} onClick={() => setRankingScope('general')}>
                Général
              </button>
            </div>
            {rankingScope === 'general' ? (
              <GeneralStanding participants={participants} />
            ) : (
            <>
            <h2>{finalists?.selected_campus ? `Top 20 · ${finalists.selected_campus.name}` : content.finalistes.title}</h2>
            {(() => {
              const listed = finalists?.campuses?.length
                ? finalists.campuses
                : (edition?.campuses ?? []).map((campus) => ({
                    id: campus.id,
                    name: campus.name,
                    acronym: campus.acronym || campus.code,
                    logo_url: campus.logo_url ?? null,
                  }));
              const ordered = [...listed].sort((left, right) => {
                if (left.id === registration?.campus.id) return -1;
                if (right.id === registration?.campus.id) return 1;
                return left.name.localeCompare(right.name, 'fr');
              });
              if (ordered.length === 0) return null;
              return (
              <div className="arena-finalist-switch" role="tablist" aria-label="Campus du Top 20">
                {ordered.map((campus, index) => {
                  const selected = (finalistCampusId ?? finalists?.selected_campus?.id ?? registration?.campus.id) === campus.id;
                  const mine = registration?.campus.id === campus.id;
                  return (
                    <button
                      key={campus.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={selected ? 'is-on' : ''}
                      onClick={() => {
                        setFinalistCampusId(campus.id);
                        void apiClient
                          .get<NonNullable<FinalistsPayload>>('/arena/finalists', { params: { campus_id: campus.id } })
                          .then((res) => {
                            setFinalists(res.data);
                            setFinalistsNote(null);
                          })
                          .catch((err) => {
                            setFinalists(null);
                            const note = err && typeof err === 'object' && 'response' in err
                              ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
                              : null;
                            setFinalistsNote(note || 'Top 20 indisponible pour ce campus.');
                          });
                      }}
                    >
                      <ArenaMark name={campus.name} acronym={campus.acronym} logoUrl={campus.logo_url} color={campusColor(index)} />
                      <span>{mine ? 'Mon campus' : campus.acronym || campus.name}</span>
                    </button>
                  );
                })}
              </div>
              );
            })()}
            {finalists ? (
              <>
                <p className="studio-lead">
                  {finalists.status === 'provisional'
                    ? `Classement provisoire. Recours jusqu’à ${finalists.appeal_until ?? '12:00'}, heure de Dakar. Le Top 20 définitif est annoncé juste après.`
                    : <>
                        Publié le{' '}
                        {new Intl.DateTimeFormat('fr-FR', {
                          timeZone: edition?.timezone || 'Africa/Dakar',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(finalists.published_at))}
                        . {content.finalistes.hat_copy}
                      </>}
                </p>
                <ol className="arena-board">
                  {finalists.finalists.map((row) => (
                    <li key={`${row.rank}-${row.pseudonym}`}>
                      <span className="arena-rank">#{row.rank}</span>
                      <span className="arena-person">
                        <ArenaMark
                          name={finalists.selected_campus?.name || row.campus}
                          acronym={finalists.selected_campus?.acronym}
                          logoUrl={finalists.selected_campus?.logo_url}
                        />
                        <span>
                          <strong>{row.pseudonym}</strong>
                          <span>{row.campus}</span>
                        </span>
                      </span>
                      <span className="arena-score">{row.score}</span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <div className="arena-empty-board">
                <p>{finalistsNote ?? content.finalistes.empty_note}</p>
                <p>
                  {(() => {
                    const activeId = finalistCampusId ?? registration?.campus.id;
                    const wave = edition?.campuses.find((campus) => campus.id === activeId)?.wave;
                    if (wave === 2) return 'Le Top 20 de cette vague est publié le samedi 16 janvier.';
                    if (wave === 1) return 'Le Top 20 de cette vague est publié le samedi 9 janvier.';
                    return 'Chaque campus publie son Top 20 le samedi de sa vague, le 9 ou le 16 janvier.';
                  })()}
                </p>
              </div>
            )}
            </>
            )}
            {campusCup ? (
              <>
                <h2>Campus Cup</h2>
                <p className="studio-lead">{campusCup.formula_label}</p>
                {campusCup.co_champions && campusCup.co_champions.length > 1 ? (
                  <p className="studio-lead">Co-champions : chaque campus en tête à égalité reçoit un trophée officiel.</p>
                ) : null}
                {campusCup.standings.length > 0 ? (
                  <>
                    <p className="studio-lead">
                      <span className="inline-block h-3 w-3 rounded bg-[#4146a3]" /> Champions Week (70 %) ·{' '}
                      <span className="inline-block h-3 w-3 rounded bg-[#ff731c]" /> Grande Finale (30 %)
                    </p>
                    <ol className="arena-board">
                      {campusCup.standings.map((row, index) => {
                        const campus = edition?.campuses.find((item) => item.id === row.campus_id);
                        const digitalPart = (row.digital_100 ?? 0) * 0.7;
                        const livePart = (row.live_100 ?? 0) * 0.3;
                        return (
                          <li key={row.campus_id}>
                            <span className="arena-rank">#{row.rank}</span>
                            <span className="arena-person">
                              <ArenaMark name={row.campus_name} acronym={campus?.acronym} logoUrl={campus?.logo_url} color={campusColor(index)} />
                              <span>
                                <strong>{row.campus_name}</strong>
                                {row.digital_100 !== undefined || row.live_100 !== undefined ? (
                                  <span className="flex h-2 w-full overflow-hidden rounded-full bg-white" style={{ marginTop: 6 }}>
                                    <span className="h-full bg-[#4146a3]" style={{ width: `${Math.max(0, Math.min(100, digitalPart))}%` }} />
                                    <span className="h-full bg-[#ff731c]" style={{ width: `${Math.max(0, Math.min(100, livePart))}%` }} />
                                  </span>
                                ) : null}
                              </span>
                            </span>
                            <span className="arena-score">{row.display_2dp ?? row.score}</span>
                          </li>
                        );
                      })}
                    </ol>
                    {campusCup.representatives && campusCup.representatives.length > 0 ? (
                      <details>
                        <summary className="studio-lead" style={{ cursor: 'pointer', fontWeight: 700 }}>
                          Détail des 10 représentants par campus
                        </summary>
                        {campusCup.representatives.map((group) => (
                          <div key={group.campus_id}>
                            <h3>{group.campus_name}</h3>
                            <ul className="studio-lead">
                              {group.players.map((player) => (
                                <li key={player.user_id}>
                                  {player.pseudonym} — {player.cw_points ?? 'Inconnu'} pts CW
                                  {player.correct_time_ms != null
                                    ? ` · ${(player.correct_time_ms / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} s`
                                    : ''}
                                  {player.stage_points != null ? ` · ${player.stage_points} pt(s) GF` : ''}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </details>
                    ) : null}
                  </>
                ) : (
                  <p className="studio-lead">Le classement Campus Cup sera publié après contrôle de la Grande Finale.</p>
                )}
                <details>
                  <summary className="studio-lead" style={{ cursor: 'pointer', fontWeight: 700 }}>
                    Comment lire le calcul
                  </summary>
                  <p className="studio-lead">
                    Score = 70 × (addition des 10 représentants en Champions Week / 2 000) + 30 × (points de progression
                    en Grande Finale / 19). Chaque représentant compte pour sa meilleure étape : tour 1 = 0, tour 2 = 1,
                    Final Five = 2, Ultimate = 3, champion = 4. À égalité parfaite, les campus sont co-champions.
                  </p>
                </details>
              </>
            ) : null}
            {grandeFinale ? (
              <>
                <h2>Grande Finale</h2>
                <p className="studio-lead">{grandeFinale.selection_label}</p>
                <ul className="studio-lead">
                  {grandeFinale.structure.map((round) => (
                    <li key={round.round}>{round.label} — {round.detail}</li>
                  ))}
                </ul>
                {grandeFinale.published && grandeFinale.finalists.length > 0 ? (
                  <ol className="arena-board">
                    {grandeFinale.finalists.map((row) => (
                      <li key={row.user_id}>
                        <span className="arena-rank">#{row.rank}</span>
                        <span className="arena-name">{row.pseudonym}</span>
                        <span className="arena-campus">
                          {row.campus}
                          {row.mode === 'wildcard' ? ' · meilleur score' : ''}
                        </span>
                        <span className="arena-score">{row.score}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="studio-lead">Les 20 Grand Finalists seront annoncés après la Champions Week.</p>
                )}
              </>
            ) : null}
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

        {tab === 'pedigree' ? <ArenaJourney campuses={edition?.campuses ?? []} /> : null}

        {tab === 'calendrier' ? (
          <ArenaCalendar
            campuses={edition?.campuses ?? []}
            periods={edition?.periods ?? []}
            timezone={edition?.timezone || 'Africa/Dakar'}
          />
        ) : null}
      </div>
    </div>
  );
}
