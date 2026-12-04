import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { BadgeGrid } from '@components/ui/badges/BadgeGrid';
import { Routes } from '@constants/Routes';
import { apiClient } from '@services/api/apiClient';

type Notebook = {
  access?: 'open' | 'empty' | 'embargoed';
  message?: string;
  available_after_label?: string;
  open_count: number;
  pending_count?: number;
  categories: {
    category_name: string;
    open_count: number;
    mistakes: {
      question_id: string;
      question_text: string;
      your_answer: string | null;
      correct_answer: string | null;
      explanation: string | null;
      wrong_count: number;
    }[];
  }[];
};

type ReviewQuestion = {
  question_id: string;
  question_text: string;
  options: { id: string; label: string }[];
};

type Badge = { code: string; name: string; motif: string; how: string; earned: boolean; premiumOnly: boolean };
type StyleItem = { code: string; name: string; kind: 'frame' | 'theme' | 'avatar'; locked: boolean };

function apiError(error: unknown): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error;
    if (message) return message;
  }
  return 'Action impossible pour le moment.';
}

function isPremiumDenied(error: unknown): boolean {
  const message = apiError(error);
  const status = error && typeof error === 'object' && 'response' in error
    ? (error as { response?: { status?: number } }).response?.status
    : undefined;
  return status === 403 || message.includes('réservé au Premium') || message.includes('reserve');
}

type SectionKey = 'notebook' | 'badges' | 'style' | 'goal' | 'stats';
type CarnetTab = 'erreurs' | 'badges' | 'style' | 'semaine';
type StyleKind = StyleItem['kind'];

export function CarnetPage() {
  const navigate = useNavigate();
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [styles, setStyles] = useState<StyleItem[]>([]);
  const [goal, setGoal] = useState<{ label: string; progress: number; target: number; reminder_enabled: boolean } | null>(null);
  const [stats, setStats] = useState<{ category_name: string; plays: number; open_mistakes: number }[]>([]);
  const [review, setReview] = useState<ReviewQuestion[] | null>(null);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<CarnetTab>('erreurs');
  const [styleKind, setStyleKind] = useState<StyleKind>('frame');
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [locks, setLocks] = useState<Record<SectionKey, boolean>>({
    notebook: false,
    badges: false,
    style: false,
    goal: false,
    stats: false,
  });
  const [sectionErrors, setSectionErrors] = useState<Partial<Record<SectionKey, string>>>({});
  const [booted, setBooted] = useState(false);

  const load = async (options?: { keepNotice?: boolean }) => {
    if (!options?.keepNotice) setNotice(null);
    const [book, badgeRes, styleRes, goalRes, statsRes] = await Promise.allSettled([
      apiClient.get<Notebook>('/progression/notebook'),
      apiClient.get<{ badges: Badge[] }>('/progression/badges'),
      apiClient.get<{ catalog: StyleItem[] }>('/progression/style'),
      apiClient.get<{ label: string; progress: number; target: number; reminder_enabled: boolean }>('/progression/goal'),
      apiClient.get<{ categories: { category_name: string; plays: number; open_mistakes: number }[] }>('/progression/stats'),
    ]);

    const nextLocks = { ...locks };
    const nextErrors: Partial<Record<SectionKey, string>> = {};

    const apply = <T,>(key: SectionKey, result: PromiseSettledResult<T>, onOk: (value: T) => void) => {
      if (result.status === 'fulfilled') {
        onOk(result.value);
        nextLocks[key] = false;
        return;
      }
      if (isPremiumDenied(result.reason)) nextLocks[key] = true;
      else nextErrors[key] = apiError(result.reason);
    };

    apply('notebook', book, (res) => {
      setNotebook(res.data);
      setOpenCategory((current) => {
        const names = res.data.categories.map((category) => category.category_name);
        if (current && names.includes(current)) return current;
        return names[0] ?? null;
      });
    });
    apply('badges', badgeRes, (res) => setBadges(res.data.badges));
    apply('style', styleRes, (res) => setStyles(res.data.catalog));
    apply('goal', goalRes, (res) => setGoal(res.data));
    apply('stats', statsRes, (res) => setStats(res.data.categories));
    setLocks(nextLocks);
    setSectionErrors(nextErrors);
    setBooted(true);
  };

  useEffect(() => {
    void load();
  }, []);

  const startReview = async () => {
    try {
      const res = await apiClient.get<{ questions: ReviewQuestion[] }>('/progression/review');
      setReview(res.data.questions);
      setReviewIndex(0);
      setPicks({});
    } catch (error) {
      if (isPremiumDenied(error)) setLocks((current) => ({ ...current, notebook: true }));
      else setNotice(apiError(error));
    }
  };

  const submitReview = async () => {
    if (!review) return;
    try {
      const res = await apiClient.post<{ resolved: number; points_awarded: number }>('/progression/review', {
        answers: review.map((question) => ({ questionId: question.question_id, selected: picks[question.question_id] })),
      });
      setNotice(`${res.data.resolved} erreur(s) corrigée(s). Points ajoutés : ${res.data.points_awarded}.`);
      setReview(null);
      setReviewIndex(0);
      await load({ keepNotice: true });
    } catch (error) {
      setNotice(apiError(error));
    }
  };

  const equip = async (kind: StyleItem['kind'], code: string) => {
    const key = kind === 'frame' ? 'frame_code' : kind === 'theme' ? 'theme_code' : 'avatar_code';
    try {
      await apiClient.patch('/progression/style', { [key]: code });
      await load();
    } catch (error) {
      setNotice(apiError(error));
    }
  };

  const goalRatio = goal && goal.target > 0 ? Math.min(100, Math.round((goal.progress / goal.target) * 100)) : 0;
  const currentQuestion = review?.[reviewIndex] ?? null;
  const styleItems = styles.filter((item) => item.kind === styleKind);
  const styleLabel = styleKind === 'frame' ? 'Cadre' : styleKind === 'theme' ? 'Thème' : 'Avatar';

  const selectTab = (next: CarnetTab) => {
    if (next === 'style') return;
    setTab(next);
    window.requestAnimationFrame(() => {
      pageRef.current?.scrollIntoView({ block: 'start' });
    });
  };

  return (
    <div className="studio-page" ref={pageRef}>
      <div className="studio-chrome">
        <header className="studio-top">
          <button type="button" className="studio-back" onClick={() => navigate(Routes.HOME)}>
            Retour à l’accueil
          </button>
          <h1>Carnet</h1>
          <p>La révision n’ajoute aucun point au classement.</p>
        </header>
        <div className="studio-tabs" role="tablist" aria-label="Sections du carnet">
          {([
            ['erreurs', 'Erreurs', false],
            ['badges', 'Badges', false],
            ['style', 'Style', true],
            ['semaine', 'Semaine', false],
          ] as const).map(([id, label, unavailable]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`carnet-tab-${id}`}
              aria-selected={tab === id}
              aria-disabled={unavailable}
              aria-controls="carnet-panel"
              disabled={unavailable}
              title={unavailable ? 'Bientôt disponible' : undefined}
              onClick={() => selectTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="studio-panel" role="tabpanel" id="carnet-panel" aria-labelledby={`carnet-tab-${tab}`}>
        {tab === 'erreurs' ? (
          <section className="studio-card">
            <h2>Carnet d’erreurs</h2>
            {locks.notebook ? (
              <PremiumLock
                onOpen={() => navigate(Routes.PREMIUM)}
                body="Le carnet d’erreurs sert à revoir tes ratés. Il n’ajoute aucun point, et il ne change pas le classement."
              />
            ) : (
              <>
                <p className="studio-lead">La révision affiche 0 point ajouté.</p>
                {sectionErrors.notebook ? (
                  <div className="studio-error-block" role="alert">
                    <p className="studio-error">{sectionErrors.notebook}</p>
                    <button type="button" className="studio-btn is-secondary" onClick={() => void load()}>
                      Réessayer
                    </button>
                  </div>
                ) : null}
                {notice ? <p className="studio-callout" role="status">{notice}</p> : null}
                {notebook?.access === 'empty' ? (
                  <p className="studio-empty" role="status">
                    {notebook.message || 'Aucune erreur à revoir pour le moment'}
                  </p>
                ) : null}
                {notebook?.access === 'embargoed' ? (
                  <p className="studio-callout" role="status">
                    {notebook.message ||
                      `Disponible ${notebook.available_after_label ?? 'après clôture du jour'}.`}
                  </p>
                ) : null}
                {notebook &&
                (notebook.access === 'open' || (!notebook.access && notebook.open_count > 0)) ? (
                  <p className="studio-count">{notebook.open_count} question(s) encore ouvertes.</p>
                ) : null}
                {!review &&
                notebook &&
                (notebook.access === 'open' || (!notebook.access && notebook.open_count > 0))
                  ? notebook.categories.map((category) => {
                      const open = openCategory === category.category_name;
                      return (
                        <div key={category.category_name} className="carnet-group">
                          <button
                            type="button"
                            className={open ? 'carnet-cat-row is-open' : 'carnet-cat-row'}
                            aria-expanded={open}
                            onClick={() => setOpenCategory(open ? null : category.category_name)}
                          >
                            <span>{category.category_name}</span>
                            <span>{category.open_count}</span>
                          </button>
                          {open ? (
                            <ul className="carnet-mistakes">
                              {category.mistakes.map((mistake) => (
                                <li key={mistake.question_id}>
                                  <p className="carnet-question">{mistake.question_text}</p>
                                  <p>
                                    <span>Ta réponse</span> {mistake.your_answer ?? '—'}
                                  </p>
                                  <p>
                                    <span>Bonne réponse</span> {mistake.correct_answer ?? '—'}
                                  </p>
                                  {mistake.explanation ? (
                                    <p className="carnet-explain">{mistake.explanation}</p>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      );
                    })
                  : null}
                {!review &&
                notebook &&
                notebook.open_count > 0 &&
                (notebook.access === 'open' || !notebook.access) ? (
                  <button type="button" className="studio-btn" onClick={() => void startReview()}>
                    Refaire les questions ratées
                  </button>
                ) : null}
                {currentQuestion ? (
                  <div className="carnet-review">
                    <p className="carnet-step">Question {reviewIndex + 1} sur {review?.length ?? 0}</p>
                    <fieldset>
                      <legend>{currentQuestion.question_text}</legend>
                      {(Array.isArray(currentQuestion.options) ? currentQuestion.options : []).map((option) => (
                        <label key={option.id} className={picks[currentQuestion.question_id] === option.id ? 'is-on' : ''}>
                          <input
                            type="radio"
                            name={currentQuestion.question_id}
                            checked={picks[currentQuestion.question_id] === option.id}
                            onChange={() => setPicks((current) => ({ ...current, [currentQuestion.question_id]: option.id }))}
                          />
                          {option.label}
                        </label>
                      ))}
                    </fieldset>
                    <div className="studio-actions">
                      {reviewIndex > 0 ? (
                        <button type="button" className="studio-btn is-secondary" onClick={() => setReviewIndex((index) => Math.max(0, index - 1))}>
                          Précédente
                        </button>
                      ) : null}
                      {review && reviewIndex < review.length - 1 ? (
                        <button
                          type="button"
                          className="studio-btn"
                          disabled={!picks[currentQuestion.question_id]}
                          onClick={() => setReviewIndex((index) => index + 1)}
                        >
                          Suivante
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="studio-btn"
                          disabled={!picks[currentQuestion.question_id]}
                          onClick={() => void submitReview()}
                        >
                          Corriger sans marquer de points
                        </button>
                      )}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </section>
        ) : null}

        {tab === 'badges' ? (
          <section className="studio-card">
            <h2>Badges d’Afrique de l’Ouest</h2>
            {locks.badges ? (
              <PremiumLock onOpen={() => navigate(Routes.PREMIUM)} body="Les médaillons déjà obtenus restent les mêmes objets. Un badge non obtenu reste mat." />
            ) : (
              <>
                <p className="studio-lead">Médaillons de terre cuite, indigo waxi et or du Sahel. Un badge non obtenu reste le même objet, mat.</p>
                {sectionErrors.badges ? <p className="studio-error">{sectionErrors.badges}</p> : null}
                <BadgeGrid badges={badges} />
              </>
            )}
          </section>
        ) : null}

        {tab === 'style' ? (
          <section className="studio-card">
            <h2>Style</h2>
            {locks.style ? (
              <PremiumLock onOpen={() => navigate(Routes.PREMIUM)} body="Cadres, thèmes et avatars Premium restent visibles, marqués, et non équipables." />
            ) : (
              <>
                {sectionErrors.style ? <p className="studio-error">{sectionErrors.style}</p> : null}
                <div className="studio-tabs" role="tablist" aria-label="Type de style">
                  {([
                    ['frame', 'Cadre'],
                    ['theme', 'Thème'],
                    ['avatar', 'Avatar'],
                  ] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={styleKind === id}
                      onClick={() => setStyleKind(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {sectionErrors.style ? null : styleItems.length === 0 ? (
                  <p className="studio-empty">{booted ? `Aucun ${styleLabel.toLowerCase()} pour le moment.` : 'Chargement…'}</p>
                ) : (
                  <div className="carnet-style-grid">
                    {styleItems.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        className={item.locked ? 'is-locked' : ''}
                        disabled={item.locked}
                        onClick={() => void equip(styleKind, item.code)}
                      >
                        <span>{item.name}</span>
                        <em>{item.locked ? 'Premium' : 'Équiper'}</em>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        ) : null}

        {tab === 'semaine' ? (
          <>
            <section className="studio-card">
              <h2>Objectif de la semaine</h2>
              {locks.goal ? (
                <PremiumLock onOpen={() => navigate(Routes.PREMIUM)} body="Le rappel et le gel de série font partie des outils d’entraînement. Ils n’ajoutent aucun point." />
              ) : goal ? (
                <>
                  {sectionErrors.goal ? <p className="studio-error">{sectionErrors.goal}</p> : null}
                  <p className="studio-lead">{goal.label}</p>
                  <p className="studio-count">{goal.progress}/{goal.target}</p>
                  <div className="carnet-meter" aria-hidden>
                    <span style={{ width: `${goalRatio}%` }} />
                  </div>
                  <div className="studio-actions">
                    <button
                      type="button"
                      className="studio-btn is-secondary"
                      onClick={() => void apiClient.patch('/progression/reminder', { enabled: !goal.reminder_enabled }).then(() => load())}
                    >
                      {goal.reminder_enabled ? 'Rappel activé' : 'Activer le rappel'}
                    </button>
                    <button
                      type="button"
                      className="studio-btn is-secondary"
                      onClick={() => void apiClient.post('/progression/streak-freeze').then(() => load()).catch((error) => setNotice(apiError(error)))}
                    >
                      Geler la série
                    </button>
                  </div>
                  {notice ? <p className="studio-callout" role="status">{notice}</p> : null}
                </>
              ) : (
                <p className="studio-empty">{sectionErrors.goal ?? (booted ? 'Objectif indisponible pour le moment.' : 'Chargement…')}</p>
              )}
            </section>
            <section className="studio-card">
              <h2>30 derniers jours</h2>
              {locks.stats ? (
                <PremiumLock onOpen={() => navigate(Routes.PREMIUM)} body="Les stats de 30 jours résument tes parties classées et tes erreurs ouvertes. Elles ne changent pas le score." />
              ) : (
                <>
                  {sectionErrors.stats ? <p className="studio-error">{sectionErrors.stats}</p> : stats.length === 0 ? (
                    <p className="studio-empty">{booted ? 'Aucune statistique sur 30 jours.' : 'Chargement…'}</p>
                  ) : null}
                  <ul className="carnet-stats">
                    {stats.map((row) => (
                      <li key={row.category_name}>
                        <strong>{row.category_name}</strong>
                        <span>{row.plays} parties classées</span>
                        <span>{row.open_mistakes} erreurs ouvertes</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
}

function PremiumLock({ body, onOpen }: { body: string; onOpen: () => void }) {
  return (
    <div className="studio-lock">
      <h3>Réservé au Premium</h3>
      <p>{body}</p>
      <button type="button" className="studio-btn" onClick={onOpen}>
        Voir le Premium
      </button>
    </div>
  );
}
