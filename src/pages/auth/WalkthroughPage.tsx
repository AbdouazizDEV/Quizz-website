import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '@components/ui/auth/AuthShell';
import { WalkthroughBottomBar } from '@components/ui/walkthrough/WalkthroughBottomBar';
import { WalkthroughCarousel } from '@components/ui/walkthrough/WalkthroughCarousel';
import { WalkthroughPagination } from '@components/ui/walkthrough/WalkthroughPagination';
import { Routes } from '@constants/Routes';
import { useAutoCarousel } from '@hooks/useAutoCarousel';
import type { WalkthroughSlide } from '@app-types/walkthrough.types';

const SLIDES: WalkthroughSlide[] = [
  {
    id: 'slide-1',
    title: 'Crée, partage et joue à des quiz quand tu veux',
    image: '/assets/icons/image1.png',
  },
  {
    id: 'slide-2',
    title: 'Explore des catégories variées pour progresser à ton rythme',
    image: '/assets/icons/image2.png',
  },
  {
    id: 'slide-3',
    title: 'Défie tes amis, grimpe au classement et vise les gains',
    image: '/assets/icons/image3.png',
  },
];

export function WalkthroughPage() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  useAutoCarousel({ itemCount: SLIDES.length, intervalMs: 3_000, setIndex: setActiveIndex });
  const current = SLIDES[activeIndex] ?? SLIDES[0];

  return (
    <AuthShell
      variant="walkthrough"
      artSrc={current.image}
      headline={current.title}
      subline="Le même Quizz+ que sur mobile, pensé pour le web. Tu peux aussi t’inscrire avec Google."
      footer={
        <WalkthroughBottomBar
          onPressStart={() => navigate(Routes.CREATE_ACCOUNT_TYPE)}
          onPressSignin={() => navigate(Routes.LOGIN)}
        />
      }
    >
      <WalkthroughCarousel slides={SLIDES} activeIndex={activeIndex} />
      <WalkthroughPagination total={SLIDES.length} activeIndex={activeIndex} />
    </AuthShell>
  );
}
