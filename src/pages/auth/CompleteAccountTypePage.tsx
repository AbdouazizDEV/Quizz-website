import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '@components/ui/auth/AuthShell';
import {
  AccountTypeOption,
  AccountTypeOptionCard,
} from '@components/ui/onboarding/AccountTypeOptionCard';
import { OnboardingNavbar } from '@components/ui/onboarding/OnboardingNavbar';
import { Routes } from '@constants/Routes';
import { useOnboardingRegisterStore } from '@stores/onboardingRegisterStore';

const OPTIONS: AccountTypeOption[] = [
  { id: 'personal', label: 'Personnel', gradientStart: '#FFB703', icon: 'user' },
  { id: 'teacher', label: 'Professeur', gradientStart: '#FB8500', icon: 'users' },
  { id: 'student', label: 'Étudiant', gradientStart: '#00B894', icon: 'user-check' },
  { id: 'professional', label: 'Professionnel', gradientStart: '#FF6B6B', icon: 'briefcase' },
];

export function CompleteAccountTypePage() {
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const setAccountTypeId = useOnboardingRegisterStore((s) => s.setAccountTypeId);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setAccountTypeId(id);
    navigate(Routes.COMPLETE_ACCOUNT_WORKPLACE);
  };

  return (
    <AuthShell
      artSrc="/assets/icons/image1.png"
      headline="Complète ton profil"
      subline="Quelques infos pour personnaliser ton expérience Quizz+."
    >
      <OnboardingNavbar progress={1 / 3} />
      <div className="auth-scroll">
        <div className="auth-text-block">
          <h1 className="auth-title create-title">
            Quel type de compte
            <br />
            te correspond ?
          </h1>
          <p className="auth-subtitle auth-subtitle--onb">
            Tu pourras le modifier plus tard dans tes paramètres.
          </p>
        </div>
        <div className="auth-options">
          {OPTIONS.map((option) => (
            <AccountTypeOptionCard
              key={option.id}
              option={option}
              selected={selectedId === option.id}
              onPress={handleSelect}
            />
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
