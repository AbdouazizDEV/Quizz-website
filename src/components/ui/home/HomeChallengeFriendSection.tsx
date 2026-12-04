import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { DuelFriendRow } from '@components/ui/defis/DuelFriendRow';
import { DuelSentModal } from '@components/ui/defis/DuelSentModal';
import { HomeSectionTitle } from '@components/ui/home/HomeSectionTitle';
import { DefisRoutes } from '@constants/defisRoutes';
import { Routes } from '@constants/Routes';
import { notifyUser } from '@platform/notify';
import { useAppError } from '@providers/AppErrorProvider';
import type { DuelSummary } from '@app-types/challenge.types';
import { createFriendDuel } from '@services/defis/duelRepository';
import { fetchFriendsForDuelPaginated } from '@services/defis/duelFriendsSearch';

interface HomeChallengeFriendSectionProps {
  userId?: string;
  isVisitor?: boolean;
}

/** Accueil — aperçu 1 ami + accès liste / duel existant (QZ-143). */
export function HomeChallengeFriendSection({
  userId,
  isVisitor = false,
}: HomeChallengeFriendSectionProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showAppError } = useAppError();
  const [sentModal, setSentModal] = useState<{
    duel: DuelSummary;
    friendName: string;
  } | null>(null);
  const [challengingId, setChallengingId] = useState<string | null>(null);

  const enabled = Boolean(userId) && !isVisitor;

  const {
    data: friendsPage,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['home-challenge-friend-preview', userId],
    queryFn: () => fetchFriendsForDuelPaginated('', 1, 1),
    enabled,
  });

  const friend = friendsPage?.items?.[0] ?? null;
  const friendsTotal = friendsPage?.total ?? 0;

  const requireAuth = useCallback(() => {
    navigate(Routes.LOGIN);
  }, [navigate]);

  const goToFriendsList = useCallback(() => {
    if (isVisitor || !userId) {
      requireAuth();
      return;
    }
    navigate(DefisRoutes.duelFriendsList);
  }, [isVisitor, navigate, requireAuth, userId]);

  const goToNetwork = useCallback(() => {
    if (isVisitor || !userId) {
      requireAuth();
      return;
    }
    navigate(Routes.NETWORK);
  }, [isVisitor, navigate, requireAuth, userId]);

  const onChallengeFriend = useCallback(
    async (friendName: string, friendId: string) => {
      if (isVisitor || !userId) {
        requireAuth();
        return;
      }
      if (challengingId) return;
      setChallengingId(friendId);
      try {
        const result = await createFriendDuel(userId, friendId);
        await queryClient.invalidateQueries({ queryKey: ['duels-pending'] });
        if (result.queued) {
          notifyUser('Duel', 'Défi enregistré — synchronisation à la reconnexion.');
          return;
        }
        if (result.data) {
          setSentModal({ duel: result.data, friendName });
        }
      } catch (error) {
        showAppError(error instanceof Error ? error.message : 'Impossible de créer le duel.', {
          title: 'Duel',
        });
      } finally {
        setChallengingId(null);
      }
    },
    [challengingId, isVisitor, queryClient, requireAuth, showAppError, userId],
  );

  return (
    <section className="home-section home-board-challenge-friend" aria-label="Défier un ami">
      <HomeSectionTitle
        title="Défier un ami"
        action={friendsTotal > 1 ? 'Voir tout' : friendsTotal === 0 ? 'Ajouter' : 'Liste'}
        onActionPress={friendsTotal === 0 ? goToNetwork : goToFriendsList}
      />

      <DuelSentModal
        open={sentModal !== null}
        friendName={sentModal?.friendName ?? ''}
        questionsCount={sentModal?.duel.questionsCount ?? 15}
        expiresAt={sentModal?.duel.expiresAt ?? new Date().toISOString()}
        onLater={() => setSentModal(null)}
        onPlayNow={() => {
          const duelId = sentModal?.duel.id;
          setSentModal(null);
          if (duelId) navigate(DefisRoutes.duelDetail(duelId));
        }}
      />

      {isVisitor || !userId ? (
        <div className="home-challenge-friend-empty">
          <p>Connecte-toi pour défier un ami en duel.</p>
          <button type="button" className="home-challenge-friend-cta" onClick={requireAuth}>
            Se connecter
          </button>
        </div>
      ) : isLoading ? (
        <div className="home-challenge-friend-loading" role="status" aria-label="Chargement">
          <div className="home-challenge-friend-skeleton" />
        </div>
      ) : isError ? (
        <div className="home-challenge-friend-empty">
          <p>Impossible de charger tes amis.</p>
          <button type="button" className="home-challenge-friend-cta" onClick={() => void refetch()}>
            Réessayer
          </button>
        </div>
      ) : !friend ? (
        <div className="home-challenge-friend-empty">
          <p>Aucun ami pour le moment. Ajoute des joueurs pour lancer un duel.</p>
          <button type="button" className="home-challenge-friend-cta" onClick={goToNetwork}>
            Voir mon réseau
          </button>
        </div>
      ) : (
        <div className="home-challenge-friend-card">
          <DuelFriendRow
            friend={friend}
            onChallenge={() => void onChallengeFriend(friend.displayName, friend.id)}
          />
          {friendsTotal > 1 ? (
            <button
              type="button"
              className="home-challenge-friend-more"
              onClick={goToFriendsList}
              aria-label={`Voir tout (${friendsTotal})`}
            >
              Voir tout ({friendsTotal}) →
            </button>
          ) : (
            <button type="button" className="home-challenge-friend-more" onClick={goToFriendsList}>
              Voir la liste →
            </button>
          )}
        </div>
      )}
    </section>
  );
}
