import { HOME_ACTION_TILES, type HomeActionTileId } from '@constants/homeActionTiles';
import { Icon } from '@components/ui/Icon';

interface HomeActionTilesProps {
  onTilePress?: (tileId: HomeActionTileId) => void;
  pulseIds?: Partial<Record<HomeActionTileId, boolean>>;
  /** Compteurs numériques Challenge / Tournoi (pas de présence Duel). */
  counts?: Partial<Record<'challenge' | 'tournament', number>>;
  loading?: boolean;
  /** Erreur dashboard : ne pas afficher un faux zéro. */
  error?: Error | string | null;
  onRetry?: () => void;
}

export function HomeActionTiles({
  onTilePress,
  pulseIds,
  counts,
  loading,
  error,
  onRetry,
}: HomeActionTilesProps) {
  const errorMessage =
    error == null ? null : error instanceof Error ? error.message : String(error);

  return (
    <div className="home-tiles-block">
      {errorMessage ? (
        <div className="home-tiles-state" role="alert">
          <p className="home-tiles-state-msg">
            {errorMessage || 'Impossible de charger Challenge et Tournoi.'}
          </p>
          {onRetry ? (
            <button type="button" className="home-tiles-retry" onClick={onRetry}>
              Réessayer
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        className="home-tiles"
        aria-busy={loading ? true : undefined}
        data-state={errorMessage ? 'error' : loading ? 'loading' : 'ready'}
      >
        {HOME_ACTION_TILES.map((tile) => {
          const count =
            tile.id === 'challenge' || tile.id === 'tournament' ? counts?.[tile.id] : undefined;
          const badgeLabel =
            tile.id === 'duel'
              ? tile.badge
              : errorMessage
                ? '—'
                : loading
                  ? '…'
                  : count != null
                    ? String(count)
                    : '0';
          return (
            <button
              key={tile.id}
              type="button"
              className="home-tile"
              data-pulse={!errorMessage && pulseIds?.[tile.id] ? 'true' : 'false'}
              disabled={Boolean(errorMessage)}
              aria-label={
                tile.id === 'duel'
                  ? tile.title
                  : errorMessage
                    ? `${tile.title}, indisponible`
                    : `${tile.title}, ${loading ? 'chargement' : `${count ?? 0} actif(s)`}`
              }
              onClick={() => {
                if (errorMessage) return;
                onTilePress?.(tile.id);
              }}
            >
              <span className="home-tile-icon" aria-hidden>
                <Icon name={tile.icon} size={20} color="#F5A623" />
              </span>
              <span className="home-tile-title">{tile.title}</span>
              <span className="home-tile-badge">{badgeLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
