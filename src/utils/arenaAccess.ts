/** Accès Arena depuis Accueil / Défis / Tournois (QZ-152). */

export type ArenaAccessTab = 'missions' | 'pedigree' | 'inscription';

export type ArenaLiveMarker = 'live' | 'idle';

/** Fuseau édition Arena : samedi = journée Live publique. */
export function arenaLiveMarker(now: Date = new Date()): ArenaLiveMarker {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Dakar',
    weekday: 'short',
  }).format(now);
  return weekday === 'Sat' ? 'live' : 'idle';
}

export function buildArenaAccessHref(tab: ArenaAccessTab = 'inscription'): string {
  if (tab === 'inscription') return '/arena';
  return `/arena?tab=${encodeURIComponent(tab)}`;
}
