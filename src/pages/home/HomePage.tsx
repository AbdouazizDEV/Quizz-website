import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { ArenaAccessEntry } from '@components/ui/arena/ArenaAccessEntry';
import { HomeActionTiles } from '@components/ui/home/HomeActionTiles';
import { HomeChallengeFriendSection } from '@components/ui/home/HomeChallengeFriendSection';
import { HomeDailyQuizSection } from '@components/ui/home/HomeDailyQuizSection';
import { HomeHeaderCard } from '@components/ui/home/HomeHeaderCard';
import {
  NotificationDeleteConfirmModal,
  NotificationMessageModal,
} from '@components/ui/home/HomeNotificationModals';
import { HomeNotificationsSheet } from '@components/ui/home/HomeNotificationsSheet';
import { HomeSettingsDrawer } from '@components/ui/home/HomeSettingsDrawer';
import { HomeTopNavbar } from '@components/ui/home/HomeTopNavbar';
import { HomeInsightCarousel, type HomeInsightItem } from '@components/ui/home/HomeInsightCarousel';
import {
  HomeLeaderboardSection,
  type HomeLeaderboardUser,
} from '@components/ui/home/HomeLeaderboardSection';
import { HomeRewardsSection } from '@components/ui/home/HomeRewardsSection';
import { HomeSectionTitle } from '@components/ui/home/HomeSectionTitle';
import { TimerFastIcon } from '@components/ui/icons/TimerFastIcon';
import type { AppNotification } from '@app-types/notification.types';
import type { DailyQuizCard } from '@app-types/dailyQuiz.types';
import { buildQuizEntryHref, buildUserProfileHref, Routes } from '@constants/Routes';
import { DefisRoutes } from '@constants/defisRoutes';
import type { HomeActionTileId } from '@constants/homeActionTiles';
import { useDailyQuizzes } from '@hooks/useDailyQuizzes';
import { useHomeFunFacts } from '@hooks/useHomeFunFacts';
import { BadgeChip } from '@components/ui/badges/BadgeChip';
import { pickFeaturedBadge } from '@constants/westAfricanBadges';
import { useAuthMe } from '@hooks/useAuthMe';
import { usePlayerBadges } from '@hooks/usePlayerBadges';
import { useDefisDashboard } from '@hooks/defis/useDefisDashboard';
import { useGlobalLeaderboard } from '@hooks/useGlobalLeaderboard';
import { useAuthStore } from '@stores/authStore';
import { isVisitorSession } from '@services/auth/visitorAccessPolicy';
import { useNotifications } from '@hooks/useNotifications';
import { useNotificationInteractions } from '@hooks/useNotificationInteractions';
import { getUserAvatarUri, resolveProfileGender } from '@utils/getUserAvatarUri';
import {
  elapsedDaysSince,
  firstNameFromDisplay,
  formatJoursLabel,
  formatLevelCodeLabel,
  getLevelProgressDetail,
  initialsFromName,
  levelCodeFromScore,
  levelProgressEndpoints,
} from '@utils/levelDisplay';
import { useAppError } from '@providers/AppErrorProvider';
import {
  FALLBACK_HOME_INSIGHTS,
  mapFunFactsToInsights,
} from '@utils/homeFunFactsDisplay';
import { premiumStatusPresentation } from '@utils/premiumStatusCopy';

export function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showAppError } = useAppError();
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [activeInsight, setActiveInsight] = useState(0);
  const token = useAuthStore((s) => s.token);
  const hasRegisteredAccount = useAuthStore((s) => s.hasRegisteredAccount);
  const { data: me, loading: meLoading, error: meError, refetch: refetchAuthMe } = useAuthMe();
  const { badges } = usePlayerBadges();
  const featuredBadge = pickFeaturedBadge(badges);
  const {
    data: defisDashboard,
    isLoading: defisDashboardLoading,
    isError: defisDashboardError,
    error: defisDashboardErrorValue,
    refetch: refetchDefisDashboard,
  } = useDefisDashboard(me?.user?.id);
  const { items: leaderboardRows, me: leaderboardMe, refetch: refetchLeaderboard } =
    useGlobalLeaderboard(5);
  const {
    data: dailyQuizzes,
    isLoading: dailyQuizzesLoading,
    error: dailyQuizzesError,
    refetch: refetchDailyQuizzes,
  } = useDailyQuizzes();
  const {
    data: funFacts,
    isLoading: funFactsLoading,
    refetch: refetchFunFacts,
  } = useHomeFunFacts();
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [settingsDrawerVisible, setSettingsDrawerVisible] = useState(false);
  const {
    items: notifications,
    unreadCount,
    loading: notificationsLoading,
    actionId: notificationActionId,
    refresh: refreshNotifications,
    markRead,
    markAllRead,
    remove: removeNotification,
    acceptFriend,
    rejectFriend,
    acceptDuel,
    rejectDuel,
  } = useNotifications();
  const {
    messageItem,
    deleteTarget,
    deleteBusy,
    handlePress: handleNotificationPress,
    requestDelete,
    cancelDelete,
    confirmDelete,
    closeMessage,
  } = useNotificationInteractions({
    markRead,
    remove: removeNotification,
    onNavigate: () => setNotificationsVisible(false),
  });

  const isVisitor = useMemo(
    () => isVisitorSession({ token, hasRegisteredAccount }),
    [token, hasRegisteredAccount],
  );

  useEffect(() => {
    const refresh = () => {
      void refetchAuthMe({ force: true });
      void refetchLeaderboard();
      void refetchDailyQuizzes();
      void refetchFunFacts();
      if (token?.trim()) {
        void refreshNotifications();
      }
    };
    refresh();
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [refetchAuthMe, refetchDailyQuizzes, refetchFunFacts, refetchLeaderboard, refreshNotifications, token]);

  useEffect(() => {
    void refetchDailyQuizzes();
  }, [location.pathname, refetchDailyQuizzes]);

  const openNotifications = useCallback(async () => {
    setNotificationsVisible(true);
    if (!token?.trim()) return;
    try {
      await refreshNotifications();
    } catch {
      showAppError('Impossible de charger les notifications pour le moment.', {
        title: 'Notifications',
        onRetry: () => {
          setNotificationsVisible(true);
          void refreshNotifications();
        },
      });
    }
  }, [refreshNotifications, showAppError, token]);

  const onAcceptDuelNotification = useCallback(
    async (item: AppNotification) => {
      try {
        const duelId = await acceptDuel(item);
        setNotificationsVisible(false);
        navigate(DefisRoutes.duelDetail(duelId));
      } catch (error) {
        showAppError(error instanceof Error ? error.message : "Impossible d'accepter le duel.", {
          title: 'Duel',
        });
      }
    },
    [acceptDuel, navigate, showAppError],
  );

  const onRejectDuelNotification = useCallback(
    async (item: AppNotification) => {
      try {
        await rejectDuel(item);
      } catch (error) {
        showAppError(error instanceof Error ? error.message : 'Impossible de refuser le duel.', {
          title: 'Duel',
        });
      }
    },
    [rejectDuel, showAppError],
  );

  const goToDailyQuiz = useCallback(
    (quiz: DailyQuizCard) => {
      if (!quiz.isPlayable) return;
      if (isVisitor) {
        navigate(Routes.LOGIN);
        return;
      }
      navigate(buildQuizEntryHref(quiz.id, { categorySlug: quiz.categorySlug }));
    },
    [isVisitor, navigate],
  );

  const goToDefisTile = useCallback(
    (tileId: HomeActionTileId) => {
      switch (tileId) {
        case 'challenge':
          navigate(DefisRoutes.challengeList);
          break;
        case 'tournament':
          navigate(DefisRoutes.tournoiList);
          break;
        case 'duel':
          navigate(DefisRoutes.duelHub);
          break;
      }
    },
    [navigate],
  );

  const insights = useMemo<HomeInsightItem[]>(() => {
    const fromApi = mapFunFactsToInsights(funFacts?.items ?? []);
    if (fromApi.length > 0) return fromApi;
    if (funFactsLoading) return [];
    return FALLBACK_HOME_INSIGHTS;
  }, [funFacts?.items, funFactsLoading]);

  const insightIdsKey = useMemo(() => insights.map((item) => item.id).join('|'), [insights]);

  useEffect(() => {
    setActiveInsight(0);
    carouselRef.current?.scrollTo({ left: 0, behavior: 'auto' });
  }, [insightIdsKey]);

  useEffect(() => {
    if (insights.length <= 1) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const tick = () => {
      if (mq.matches) return;
      setActiveInsight((prev) => (prev + 1) % insights.length);
    };
    const timer = window.setInterval(tick, 4200);
    return () => window.clearInterval(timer);
  }, [insights.length]);

  const headerVm = useMemo(() => {
    const profile = me?.profile;
    const meta = me?.user?.user_metadata as Record<string, unknown> | undefined;
    const userRaw = me?.user as Record<string, unknown> | undefined;
    const display =
      profile?.full_name?.trim() ||
      (typeof meta?.full_name === 'string' ? meta.full_name.trim() : '') ||
      (typeof meta?.username === 'string' ? meta.username.trim() : '') ||
      profile?.username?.trim() ||
      '';
    const first = firstNameFromDisplay(display || 'Joueur');
    const initials = initialsFromName(display || first);
    const score = profile?.total_score ?? 0;
    const levelCode = levelCodeFromScore(score);
    const progressDetail = getLevelProgressDetail(score);
    const progress = progressDetail.progress;
    const { left, right } = levelProgressEndpoints(score);
    const createdRaw = (profile as { created_at?: string } | undefined)?.created_at ?? userRaw?.created_at;
    const createdAt = typeof createdRaw === 'string' ? createdRaw : undefined;
    const clockLabel = formatJoursLabel(elapsedDaysSince(createdAt));
    const loadingPlaceholders = Boolean(token?.trim()) && meLoading;
    const meRank = leaderboardMe?.rank;
    const gender = resolveProfileGender(
      (profile as Record<string, unknown> | undefined)?.gender,
      meta?.gender,
    );

    return {
      userId: me?.user?.id,
      avatarInitial: initials,
      avatarUri: getUserAvatarUri(
        me?.user?.id ?? 'me',
        profile?.avatar_url ?? (typeof meta?.avatar_url === 'string' ? meta.avatar_url : undefined),
        gender,
      ),
      displayNameWithEmoji: loadingPlaceholders ? '··· 👋' : `${first} 👋`,
      totalScoreDisplay: loadingPlaceholders ? '—' : String(score),
      levelLabel: formatLevelCodeLabel(levelCode),
      levelCode,
      rankLabel: meRank ? `#${meRank}` : '#—',
      streakOrDaysLabel: loadingPlaceholders ? '···' : clockLabel,
      progressLabelLeft: left,
      progressLabelRight: right,
      pointsRemainingLabel: loadingPlaceholders ? '···' : progressDetail.remainingLabel,
      progressPercentLabel: loadingPlaceholders ? '' : `${progressDetail.percent}%`,
      progress,
    };
  }, [leaderboardMe?.rank, me, meLoading, token]);

  const leaderboardUsers = useMemo<HomeLeaderboardUser[]>(
    () =>
      leaderboardRows.map((row, idx) => ({
        id: row.id,
        name: row.displayName,
        points: row.score,
        avatar: row.avatarUrl,
        rank: row.rank || idx + 1,
      })),
    [leaderboardRows],
  );

  const premiumCard = premiumStatusPresentation({
    loading: meLoading,
    error: Boolean(meError),
    premium: me?.premium,
  });
  const premiumActive = Boolean(me?.premium && me.premium.status === 'active' && !me.premium.expired);
  const premiumPitch = !meLoading && !meError && !premiumActive;
  const showInsights = funFactsLoading || insights.length > 0;

  return (
    <div className="home-page">
      <HomeTopNavbar
        notificationCount={unreadCount}
        onPressNotifications={() => void openNotifications()}
        onPressMenu={() => setSettingsDrawerVisible(true)}
      />

      <HomeHeaderCard
        progress={headerVm.progress}
        userId={headerVm.userId}
        avatarInitial={headerVm.avatarInitial}
        avatarUri={headerVm.avatarUri}
        displayNameWithEmoji={headerVm.displayNameWithEmoji}
        totalScoreDisplay={headerVm.totalScoreDisplay}
        levelLabel={headerVm.levelLabel}
        levelCode={headerVm.levelCode}
        featuredBadge={featuredBadge}
        rankLabel={headerVm.rankLabel}
        streakOrDaysLabel={headerVm.streakOrDaysLabel}
        progressLabelLeft={headerVm.progressLabelLeft}
        progressLabelRight={headerVm.progressLabelRight}
        pointsRemainingLabel={headerVm.pointsRemainingLabel}
        progressPercentLabel={headerVm.progressPercentLabel}
        onPressAvatar={() => navigate(Routes.PROFILE)}
      />

      <div className="home-board">
        <section className="home-section home-board-premium" aria-live="polite">
          <article className="home-premium-card">
            <h2 className="home-premium-title">
              {premiumCard.title}
              {featuredBadge ? <BadgeChip badge={featuredBadge} /> : null}
            </h2>
            <p className="home-premium-body">{premiumCard.body}</p>
            {premiumPitch ? (
              <p className="home-premium-offer">
                Des outils d’entraînement pour revoir tes erreurs. Le classement reste inchangé, et l’Arena reste gratuite.
              </p>
            ) : null}
            {premiumPitch ? (
              <div className="home-premium-actions">
                <button type="button" className="home-premium-primary" onClick={() => navigate(Routes.PREMIUM)}>
                  Voir le Premium
                </button>
              </div>
            ) : null}
            {!meLoading && !meError ? (
              <ArenaAccessEntry className="home-arena-access" />
            ) : null}
          </article>
        </section>

        {showInsights ? (
        <section className="home-section home-board-insights">
          <HomeSectionTitle title="Le savoir du jour" />
          <HomeInsightCarousel
            insights={insights}
            activeIndex={activeInsight}
            onChangeIndex={setActiveInsight}
            carouselRef={carouselRef}
            loading={funFactsLoading && insights.length === 0}
          />
        </section>
        ) : null}

        <section className="home-section home-board-categories">
          <button
            type="button"
            className="home-express-chip"
            onClick={() => navigate(Routes.EXPRESS)}
            aria-label="Quiz Express, entraînement rapide"
          >
            <span className="home-express-chip-icon" aria-hidden>
              <TimerFastIcon className="home-express-timer" height="1.15em" />
            </span>
            <span>
              <strong>Express</strong>
              <em>5 ou 10 questions</em>
            </span>
          </button>
          <HomeSectionTitle
            title="Quizz du jour"
            action="Voir tout"
            onActionPress={() => navigate(Routes.CATEGORIES)}
          />
          <HomeDailyQuizSection
            quizzes={dailyQuizzes?.items ?? []}
            loading={dailyQuizzesLoading}
            error={dailyQuizzesError}
            onPressQuiz={goToDailyQuiz}
          />
        </section>

        <HomeChallengeFriendSection userId={me?.user?.id} isVisitor={isVisitor} />

        <div className="home-board-tiles">
          <HomeActionTiles
            onTilePress={goToDefisTile}
            loading={defisDashboardLoading && !defisDashboard}
            error={
              defisDashboardError && !defisDashboard
                ? defisDashboardErrorValue instanceof Error
                  ? defisDashboardErrorValue
                  : 'Impossible de charger Challenge et Tournoi.'
                : null
            }
            onRetry={() => void refetchDefisDashboard()}
            counts={{
              challenge: defisDashboard?.activeChallengeCount ?? 0,
              tournament: defisDashboard?.activeTournamentCount ?? 0,
            }}
            pulseIds={{
              challenge: (defisDashboard?.activeChallengeCount ?? 0) > 0,
              tournament: (defisDashboard?.activeTournamentCount ?? 0) > 0,
              duel: (defisDashboard?.pendingDuelCount ?? 0) > 0,
            }}
          />
        </div>

        <section className="home-section home-board-rank">
          <HomeSectionTitle
            title="Top classement"
            action="Voir complet"
            onActionPress={() => navigate(Routes.PLAYERS)}
          />
          <HomeLeaderboardSection
            users={leaderboardUsers}
            onPressAvatar={(userId) => navigate(buildUserProfileHref(userId))}
          />
        </section>

        <section className="home-section home-board-rewards">
          <HomeSectionTitle title="Voir mes récompenses" />
          <HomeRewardsSection />
        </section>
      </div>

      <HomeNotificationsSheet
        visible={notificationsVisible}
        loading={notificationsLoading}
        items={notifications}
        unreadCount={unreadCount}
        actionId={notificationActionId}
        onClose={() => setNotificationsVisible(false)}
        onMarkAllRead={() => void markAllRead()}
        onPressItem={(item) => void handleNotificationPress(item)}
        onSwipeDelete={requestDelete}
        onAcceptFriend={(id) => void acceptFriend(id)}
        onRejectFriend={(id) => void rejectFriend(id)}
        onAcceptDuel={(item) => void onAcceptDuelNotification(item)}
        onRejectDuel={(item) => void onRejectDuelNotification(item)}
        onSeeAll={() => {
          setNotificationsVisible(false);
          navigate(Routes.SETTINGS_NOTIFICATIONS);
        }}
      />
      <NotificationMessageModal item={messageItem} onClose={closeMessage} />
      <NotificationDeleteConfirmModal
        item={deleteTarget}
        busy={deleteBusy}
        onCancel={cancelDelete}
        onConfirm={() => void confirmDelete()}
      />
      <HomeSettingsDrawer
        visible={settingsDrawerVisible}
        onClose={() => setSettingsDrawerVisible(false)}
        isVisitor={isVisitor}
      />
    </div>
  );
}
