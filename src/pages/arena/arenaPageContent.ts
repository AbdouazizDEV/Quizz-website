/** Fallback local si l’API n’a pas encore renvoyé page_content (migration en cours). */

export type ArenaPageContent = {
  hero_title: string;
  hero_badge: string;
  intro: string;
  calendar_note: string;
  tab_labels: {
    inscription: string;
    classement: string;
    finalistes: string;
    missions: string;
    calendrier: string;
    pedigree: string;
  };
  inscription: {
    title: string;
    lead: string;
    document_accepted: string;
    document_rejected: string;
    document_pending: string;
    document_required: string;
    partner_title: string;
    partner_lead: string;
    partner_done: string;
    partner_cta: string;
    visibility_title: string;
  };
  classement: {
    title: string;
    lead: string;
    friday_callout: string;
    empty: string;
  };
  finalistes: {
    title: string;
    empty_note: string;
    pending_note: string;
    hat_copy: string;
  };
  missions: {
    title: string;
    friday_callout: string;
    empty: string;
    quiz_section_title: string;
    live_section_title: string;
    live_empty: string;
    tie_break_mine: string;
    tie_break_other: string;
  };
  calendrier: {
    title: string;
    weekday_line: string;
    friday_line: string;
    saturday_line: string;
  };
  pedigree: { lead: string };
  phase_labels: Record<string, string>;
  mission_state_labels: Record<string, string>;
};

export const FALLBACK_ARENA_PAGE_CONTENT: ArenaPageContent = {
  hero_title: 'Arena 2026',
  hero_badge: 'Compétition nationale',
  intro: 'Lun–jeu : défis individuels. Vendredi : Top 20. Samedi : Arena Live (affrontements + scène).',
  calendar_note:
    'Les dates de chaque semaine campus figurent ci-dessous. Le fuseau et les horaires sont ceux de l’édition.',
  tab_labels: {
    inscription: 'Inscription',
    classement: 'Classement',
    finalistes: 'Top 20',
    missions: 'Missions',
    calendrier: 'Calendrier',
    pedigree: 'Pedigree',
  },
  inscription: {
    title: 'Inscription',
    lead: 'Choisis un seul campus pour cette édition. Le secours est indiqué dans la liste. Le premium Arena s’active à la confirmation.',
    document_accepted: 'Justificatif accepté. L’affiliation peut partir en qualification.',
    document_rejected: 'Justificatif rejeté. Dépose une nouvelle référence.',
    document_pending: 'Justificatif déposé. Le contrôle est en attente. L’inscription est déjà enregistrée.',
    document_required: 'Justificatif encore requis avant la qualification. L’inscription est déjà enregistrée.',
    partner_title: 'Consentement partenaire',
    partner_lead: 'Cette action est séparée de l’inscription au campus.',
    partner_done: 'Consentement partenaire enregistré. Il est distinct de l’inscription.',
    partner_cta: 'J’accepte d’être contacté par un partenaire',
    visibility_title: 'Ce qui est visible',
  },
  classement: {
    title: 'Classement',
    lead: 'Pseudonyme, campus, score et rang. Ni téléphone, ni e-mail, ni justificatif.',
    friday_callout: 'Vendredi : le Top 20 se fige puis se publie ici (onglet Top 20) avant la finale samedi.',
    empty: 'Aucun participant pour le moment.',
  },
  finalistes: {
    title: 'Top 20 finalistes',
    empty_note: 'Le Top 20 n’est pas encore publié.',
    pending_note: 'Le Top 20 se publie vendredi après les recours.',
    hat_copy: 'Tableau samedi : chapeau 1 (1–10) contre chapeau 2 (11–20).',
  },
  missions: {
    title: 'Journée Arena',
    friday_callout: 'Vendredi : aucune mission. Suivi classement + publication Top 20. Finale live samedi.',
    empty: 'Les états de mission seront affichés dès que le serveur les publie.',
    quiz_section_title: 'Quiz individuels',
    live_section_title: 'Finale live',
    live_empty: 'Aucun match te concerne pour l’instant. Le tableau est dans Pedigree.',
    tie_break_mine: 'Tu es concerné par le départage. Les missions générales restent fermées.',
    tie_break_other: 'Le départage est réservé aux ex æquo. Les missions générales restent fermées.',
  },
  calendrier: {
    title: 'Calendrier',
    weekday_line: 'Du lundi au jeudi : quiz individuels (pas d’arbitrage), fermeture à {closes_at}.',
    friday_line: 'Vendredi sans nouvelle mission. Recours jusqu’à {appeal_until}, puis publication Top 20.',
    saturday_line:
      'Samedi : finale campus (salle / en ligne) puis scène pour le top 5 — podium top 3, mort subite si égalité.',
  },
  pedigree: { lead: 'Tableau des affrontements et pedigree de la finale campus.' },
  phase_labels: {
    idle: 'Hors semaine de compétition',
    rest: 'Pas de mission aujourd’hui',
    upcoming: 'Les missions n’ont pas encore ouvert',
    in_progress: 'Quiz individuels en cours',
    closed: 'Quiz individuels clôturés',
    friday_appeal: 'Vendredi : recours ouvert, aucune nouvelle mission',
    friday_closed: 'Vendredi : recours clos. Finale campus samedi.',
    campus_finals: 'Samedi : finale campus en live',
  },
  mission_state_labels: {
    upcoming: 'À venir',
    open: 'Ouverte',
    closed: 'Clôturée',
  },
};

export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? `{${key}}`);
}
