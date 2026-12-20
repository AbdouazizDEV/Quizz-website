import { useMemo, useState } from 'react';
import { ArenaMark } from './ArenaMark';
import {
  buildArenaEvents,
  campusColor,
  type ArenaCalendarEvent,
  type ArenaCampusVisual,
  type ArenaPeriodVisual,
} from './arenaVisuals';

type View = 'month' | 'week' | 'agenda';

function parseDay(iso: string): Date {
  return new Date(`${iso}T12:00:00.000Z`);
}

function isoOf(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function startOfWeek(date: Date): Date {
  const copy = new Date(date);
  const day = copy.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  copy.setUTCDate(copy.getUTCDate() + mondayOffset);
  return copy;
}

function monthGrid(cursor: Date): Date[] {
  const first = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), 1, 12));
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    return day;
  });
}

function sameMonth(left: Date, right: Date): boolean {
  return left.getUTCFullYear() === right.getUTCFullYear() && left.getUTCMonth() === right.getUTCMonth();
}

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function ArenaCalendar({
  campuses,
  periods,
  timezone,
}: {
  campuses: ArenaCampusVisual[];
  periods: ArenaPeriodVisual[];
  timezone: string;
}) {
  const events = useMemo(() => buildArenaEvents(campuses, periods), [campuses, periods]);
  const opening = periods[0]?.starts_on ?? '2027-01-04';
  const [cursor, setCursor] = useState(() => parseDay(opening));
  const [view, setView] = useState<View>('month');
  const [selected, setSelected] = useState(opening);
  const [campusId, setCampusId] = useState<string>('all');
  const [activeId, setActiveId] = useState<string | null>(null);

  const visible = events.filter((event) => campusId === 'all' || event.campusId === campusId || event.campusId === null);
  const byDay = useMemo(() => {
    const map = new Map<string, ArenaCalendarEvent[]>();
    for (const event of visible) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  }, [visible]);

  const title = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(cursor);

  const shift = (amount: number) => {
    const next = new Date(cursor);
    if (view === 'week') next.setUTCDate(next.getUTCDate() + amount * 7);
    else next.setUTCMonth(next.getUTCMonth() + amount);
    setCursor(next);
  };

  const days = view === 'week'
    ? Array.from({ length: 7 }, (_, index) => {
        const day = startOfWeek(cursor);
        day.setUTCDate(day.getUTCDate() + index);
        return day;
      })
    : monthGrid(cursor);

  const selectedEvents = byDay.get(selected) ?? [];
  const active = visible.find((event) => event.id === activeId) ?? selectedEvents[0] ?? null;
  const agendaDays = view === 'agenda'
    ? [...byDay.keys()].filter((day) => day.startsWith(isoOf(cursor).slice(0, 7))).sort()
    : [];

  return (
    <section className="arena-cal">
      <header className="arena-cal-bar">
        <div>
          <p className="arena-kicker">Saison 2027 · {timezone}</p>
          <h2>{title}</h2>
        </div>
        <div className="arena-cal-nav">
          <button type="button" onClick={() => shift(-1)} aria-label="Période précédente">‹</button>
          <button type="button" onClick={() => { setCursor(parseDay(opening)); setSelected(opening); }}>Saison</button>
          <button type="button" onClick={() => shift(1)} aria-label="Période suivante">›</button>
        </div>
        <div className="arena-cal-views" role="tablist">
          {(['month', 'week', 'agenda'] as const).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={view === item} className={view === item ? 'is-on' : ''} onClick={() => setView(item)}>
              {item === 'month' ? 'Mois' : item === 'week' ? 'Semaine' : 'Agenda'}
            </button>
          ))}
        </div>
      </header>

      <div className="arena-cal-filters">
        <button type="button" className={campusId === 'all' ? 'is-on' : ''} onClick={() => setCampusId('all')}>Tous</button>
        {campuses.map((campus, index) => (
          <button key={campus.id} type="button" className={campusId === campus.id ? 'is-on' : ''} onClick={() => setCampusId(campus.id)}>
            <ArenaMark name={campus.name} acronym={campus.acronym} logoUrl={campus.logo_url} color={campusColor(index)} />
            <span>{campus.acronym || campus.name}</span>
          </button>
        ))}
      </div>

      {view === 'agenda' ? (
        <ol className="arena-agenda">
          {agendaDays.length === 0 ? <li className="arena-cal-empty">Aucun rendez-vous ce mois-ci.</li> : null}
          {agendaDays.map((day) => (
            <li key={day}>
              <time dateTime={day}>{new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(parseDay(day))}</time>
              <ul>
                {(byDay.get(day) ?? []).map((event) => (
                  <li key={event.id}>
                    <button type="button" style={{ borderColor: event.color }} onClick={() => { setSelected(day); setActiveId(event.id); }}>
                      <i style={{ background: event.color }} />
                      <strong>{event.title}</strong>
                      <span>{event.detail}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      ) : (
        <div className={`arena-month ${view === 'week' ? 'is-week' : ''}`}>
          {WEEKDAYS.map((label) => <span key={label} className="arena-dow">{label}</span>)}
          {days.map((day) => {
            const iso = isoOf(day);
            const items = byDay.get(iso) ?? [];
            return (
              <button
                key={iso}
                type="button"
                className={`arena-day${iso === selected ? ' is-selected' : ''}${sameMonth(day, cursor) || view === 'week' ? '' : ' is-out'}`}
                onClick={() => { setSelected(iso); setActiveId(items[0]?.id ?? null); }}
              >
                <time dateTime={iso}>{day.getUTCDate()}</time>
                <span className="arena-day-events">
                  {items.slice(0, 3).map((event) => (
                    <em key={event.id} style={{ background: event.color }}>{event.title}</em>
                  ))}
                  {items.length > 3 ? <small>+{items.length - 3}</small> : null}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <aside className="arena-cal-detail">
        <p className="arena-kicker">{selected}</p>
        {selectedEvents.length === 0 ? <p>Journée libre.</p> : null}
        {selectedEvents.map((event) => (
          <article key={event.id} className={active?.id === event.id ? 'is-active' : ''} style={{ borderColor: event.color }}>
            <strong>{event.title}</strong>
            <p>{event.detail}</p>
            {event.place ? <p>{event.place}</p> : null}
          </article>
        ))}
      </aside>
    </section>
  );
}
