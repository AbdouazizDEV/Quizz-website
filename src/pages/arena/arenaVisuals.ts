export type ArenaCampusVisual = {
  id: string;
  name: string;
  acronym?: string | null;
  logo_url?: string | null;
  wave?: number | null;
  finale_at?: string | null;
  finale_place?: string | null;
};

export type ArenaPeriodVisual = {
  label: string;
  starts_on: string;
  ends_on: string;
  sort_order?: number;
  kind?: string;
};

const PALETTE = ['#F89810', '#1F4BFF', '#0E9F6E', '#E11D48', '#7C3AED', '#0F766E', '#DB2777'];

export function campusColor(index: number): string {
  return PALETTE[index % PALETTE.length] ?? '#F89810';
}

export function colorByCampus(campuses: readonly ArenaCampusVisual[]): Map<string, string> {
  const map = new Map<string, string>();
  campuses.forEach((campus, index) => map.set(campus.id, campusColor(index)));
  return map;
}

export type ArenaCalendarEvent = {
  id: string;
  date: string;
  title: string;
  detail: string;
  color: string;
  campusId: string | null;
  place?: string | null;
};

function datesBetween(start: string, end: string): string[] {
  const days: string[] = [];
  const cursor = new Date(`${start}T12:00:00.000Z`);
  const last = new Date(`${end}T12:00:00.000Z`);
  if (Number.isNaN(cursor.getTime()) || Number.isNaN(last.getTime())) return days;
  while (cursor.getTime() <= last.getTime()) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function buildArenaEvents(
  campuses: readonly ArenaCampusVisual[],
  periods: readonly ArenaPeriodVisual[],
): ArenaCalendarEvent[] {
  const colors = colorByCampus(campuses);
  const events: ArenaCalendarEvent[] = [];
  const wavePeriod = (sort: number) => periods.find((period) => period.sort_order === sort);
  const pushCampusSpan = (campus: ArenaCampusVisual, start: string, end: string, title: string, detail: string) => {
    for (const date of datesBetween(start, end)) {
      events.push({
        id: `${campus.id}-${date}-${title}`,
        date,
        title,
        detail,
        color: colors.get(campus.id) ?? '#F89810',
        campusId: campus.id,
      });
    }
  };

  for (const campus of campuses) {
    const wave = campus.wave === 1 || campus.wave === 2 ? wavePeriod(campus.wave) : null;
    if (wave) {
      const missionEnd = addDays(wave.starts_on, 4);
      pushCampusSpan(
        campus,
        wave.starts_on,
        missionEnd < wave.ends_on ? missionEnd : wave.ends_on,
        `Missions · ${campus.acronym || campus.name}`,
        `Cinq missions de dix questions. Vague ${campus.wave}.`,
      );
      events.push({
        id: `${campus.id}-top20-${wave.ends_on}`,
        date: wave.ends_on,
        title: `Top 20 · ${campus.acronym || campus.name}`,
        detail: 'Classement provisoire, recours, puis Top 20 définitif.',
        color: colors.get(campus.id) ?? '#F89810',
        campusId: campus.id,
      });
    }
    const finaleDay = campus.finale_at?.slice(0, 10);
    if (finaleDay) {
      events.push({
        id: `${campus.id}-finale`,
        date: finaleDay,
        title: `Finale · ${campus.acronym || campus.name}`,
        detail: 'Finale physique : 20 joueurs, dix représentants Champions Week.',
        color: colors.get(campus.id) ?? '#F89810',
        campusId: campus.id,
        place: campus.finale_place,
      });
    }
  }

  const finals = periods.find((period) => period.sort_order === 3);
  if (finals && campuses.every((campus) => !campus.finale_at)) {
    campuses.forEach((campus, index) => {
      const day = addDays(finals.starts_on, index % 5);
      if (day > finals.ends_on) return;
      events.push({
        id: `${campus.id}-finale-window`,
        date: day,
        title: `Finale à confirmer · ${campus.acronym || campus.name}`,
        detail: 'Date encore à confirmer avec l’établissement, dans la semaine du 18 au 22 janvier.',
        color: colors.get(campus.id) ?? '#F89810',
        campusId: campus.id,
      });
    });
  }

  const shared: Array<{ sort: number; title: string; detail: string; color: string }> = [
    { sort: 4, title: 'Champions Week', detail: 'En ligne, réservée aux 50 représentants campus.', color: '#1F2261' },
    { sort: 5, title: 'Annonce des 20', detail: 'Les 20 finalistes nationaux sont annoncés.', color: '#7C3AED' },
    { sort: 6, title: 'Grande Finale', detail: '20 → 10 → 5 → 3 → 1. Sacre du champion.', color: '#F89810' },
  ];
  for (const item of shared) {
    const period = periods.find((row) => row.sort_order === item.sort);
    if (!period) continue;
    for (const date of datesBetween(period.starts_on, period.ends_on)) {
      events.push({
        id: `${item.title}-${date}`,
        date,
        title: item.title,
        detail: item.detail,
        color: item.color,
        campusId: null,
      });
    }
  }

  if (events.length === 0) {
    for (const period of periods) {
      for (const date of datesBetween(period.starts_on, period.ends_on)) {
        events.push({
          id: `${period.label}-${date}`,
          date,
          title: period.label,
          detail: `${period.starts_on} → ${period.ends_on}`,
          color: '#F89810',
          campusId: null,
        });
      }
    }
  }
  return events;
}

export const ARENA_REWARDS = [
  {
    id: 'campus',
    title: 'Finales campus',
    note: 'Sur chacun des cinq campus.',
    places: [
      { place: '1er', cash: '100 000 FCFA', extra: 'lot matériel cible ≈ 150 000 FCFA' },
      { place: '2e', cash: '75 000 FCFA', extra: 'lot matériel cible ≈ 100 000 FCFA' },
      { place: '3e', cash: '50 000 FCFA', extra: 'lot matériel cible ≈ 75 000 FCFA' },
    ],
  },
  {
    id: 'finale',
    title: 'Grande Finale',
    note: 'Le 30 janvier 2027.',
    places: [
      { place: 'Champion', cash: '1 000 000 FCFA', extra: 'lot cible ≈ 500 000 FCFA' },
      { place: '2e', cash: '500 000 FCFA', extra: 'lot cible ≈ 300 000 FCFA' },
      { place: '3e', cash: '250 000 FCFA', extra: 'lot cible ≈ 200 000 FCFA' },
    ],
  },
  {
    id: 'impact',
    title: 'Campus Impact Award',
    note: 'Titre collectif, en plus du champion individuel.',
    places: [
      { place: 'Campus vainqueur', cash: '≈ 1 000 000 FCFA', extra: 'projet étudiant ou équipement du campus' },
    ],
  },
] as const;
