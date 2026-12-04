import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '@components/ui/auth/AuthShell';
import { OnboardingContinueBar } from '@components/ui/onboarding/OnboardingContinueBar';
import { OnboardingCountryPickerField } from '@components/ui/onboarding/OnboardingCountryPickerField';
import { OnboardingDateField } from '@components/ui/onboarding/OnboardingDateField';
import { OnboardingFilledField } from '@components/ui/onboarding/OnboardingFilledField';
import {
  OnboardingGenderField,
  type OnboardingGender,
} from '@components/ui/onboarding/OnboardingGenderField';
import { OnboardingInternationalPhoneField } from '@components/ui/onboarding/OnboardingInternationalPhoneField';
import { OnboardingNavbar } from '@components/ui/onboarding/OnboardingNavbar';
import { AUTH_FORM_PLACEHOLDERS } from '@constants/authFormPlaceholders';
import { getDefaultAuthCountry, toE164 } from '@constants/authCountries';
import { Routes } from '@constants/Routes';
import { notifyUser } from '@platform/notify';
import { getAuthMeFromStore, invalidateAuthMeCache } from '@services/auth/authMeRepository';
import { ApiPersonalInfoProvider } from '@services/personalInfo/ApiPersonalInfoProvider';
import { useOnboardingRegisterStore } from '@stores/onboardingRegisterStore';

function computeAge(birth: Date): number {
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function CompleteAccountProfilePage() {
  const navigate = useNavigate();
  const accountTypeId = useOnboardingRegisterStore((s) => s.accountTypeId);
  const workplaceId = useOnboardingRegisterStore((s) => s.workplaceId);
  const clearOnboarding = useOnboardingRegisterStore((s) => s.clear);

  const me = getAuthMeFromStore();
  const seedName =
    me?.profile?.full_name?.trim() ||
    (typeof me?.user?.user_metadata?.full_name === 'string'
      ? me.user.user_metadata.full_name.trim()
      : '');

  const [fullName, setFullName] = useState(seedName);
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [gender, setGender] = useState<OnboardingGender | null>(null);
  const [selectedCountry, setSelectedCountry] = useState(getDefaultAuthCountry);
  const [phoneValue, setPhoneValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const ageLabel = useMemo(() => (birthDate ? String(computeAge(birthDate)) : ''), [birthDate]);

  useEffect(() => {
    // Ne pas renvoyer vers l’étape 1 pendant/après soumission (clearOnboarding vide le store).
    if (submitting) return;
    if (!accountTypeId || !workplaceId) {
      navigate(Routes.COMPLETE_ACCOUNT_TYPE, { replace: true });
    }
  }, [accountTypeId, workplaceId, navigate, submitting]);

  const handleContinue = async () => {
    if (submitting) return;
    if (!accountTypeId || !workplaceId) {
      navigate(Routes.COMPLETE_ACCOUNT_TYPE, { replace: true });
      return;
    }
    if (!birthDate) {
      notifyUser('Profil incomplet', 'Indiquez votre date de naissance.');
      return;
    }
    const y = birthDate.getFullYear();
    const m = String(birthDate.getMonth() + 1).padStart(2, '0');
    const d = String(birthDate.getDate()).padStart(2, '0');
    const birthDateIso = `${y}-${m}-${d}`;
    const phoneE164 = toE164(selectedCountry.dial, phoneValue) || phoneValue.replace(/\s/g, '');
    if (!fullName.trim() || !phoneE164) {
      notifyUser('Profil incomplet', 'Indiquez au minimum votre nom et votre numéro de téléphone.');
      return;
    }
    if (!gender) {
      notifyUser('Profil incomplet', 'Indiquez votre genre.');
      return;
    }

    setSubmitting(true);
    try {
      const provider = new ApiPersonalInfoProvider();
      await provider.save({
        full_name: fullName.trim(),
        account_type_slug: accountTypeId,
        workplace_slug: workplaceId,
        birth_date: birthDateIso,
        country_code: selectedCountry.cca2,
        phone: phoneE164,
        gender,
      });
      await invalidateAuthMeCache();
      navigate(Routes.HOME, { replace: true });
      // Après navigation : évite que le useEffect renvoie vers le formulaire.
      clearOnboarding();
    } catch (error) {
      notifyUser(
        'Enregistrement impossible',
        error instanceof Error ? error.message : 'Réessayez dans un instant.',
      );
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      artSrc="/assets/icons/image3.png"
      headline="Dernière étape"
      subline="Ces infos restent privées et personnalisent ton expérience."
      footer={<OnboardingContinueBar onPress={() => void handleContinue()} disabled={submitting} />}
    >
      <OnboardingNavbar progress={1} onBack={() => navigate(Routes.COMPLETE_ACCOUNT_WORKPLACE)} />
      <div className="auth-text-block">
        <h1 className="auth-title profile-title">Compléter mon profil</h1>
        <p className="auth-subtitle auth-subtitle--profile">
          Bienvenue sur Quizz+. Ajoute les infos complémentaires pour finaliser ton compte.
        </p>
      </div>
      <div className="auth-scroll">
        <div className="auth-form auth-form--profile">
          <OnboardingFilledField
            label="Nom complet"
            value={fullName}
            onChangeText={setFullName}
            placeholder={AUTH_FORM_PLACEHOLDERS.fullName}
            inputProps={{ autoComplete: 'name' }}
          />
          <OnboardingDateField
            label="Date de naissance"
            value={birthDate}
            onChange={setBirthDate}
            placeholder={AUTH_FORM_PLACEHOLDERS.birthDate}
          />
          <OnboardingGenderField label="Genre" value={gender} onChange={setGender} />
          <OnboardingInternationalPhoneField
            label="Numéro de téléphone"
            country={selectedCountry}
            onChangeCountry={setSelectedCountry}
            nationalNumber={phoneValue}
            onChangePhoneNumber={setPhoneValue}
            placeholder={AUTH_FORM_PLACEHOLDERS.phone}
          />
          <OnboardingCountryPickerField
            label="Pays"
            country={selectedCountry}
            onChangeCountry={setSelectedCountry}
          />
          <OnboardingFilledField label="Âge" value={ageLabel} editable={false} />
        </div>
      </div>
    </AuthShell>
  );
}
