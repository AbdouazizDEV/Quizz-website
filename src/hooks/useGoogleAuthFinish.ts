import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { persistPasskeyAuthResult, signOutAndSyncStore } from '@services/auth/authSessionController';
import { getAuthMeFromStore } from '@services/auth/authMeRepository';
import { loginWithGoogleIdToken, toFrenchGoogleAuthError } from '@services/auth/googleAuthService';
import { mapLoginUserToAuthMe } from '@services/auth/mapLoginToAuthMe';
import { resolvePostAuthHref } from '@utils/postAuthRedirect';

export function useGoogleAuthFinish() {
  const navigate = useNavigate();
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const finishGoogleSignIn = useCallback(
    async (idToken: string) => {
      if (googleSubmitting) return;
      setGoogleError(null);
      setGoogleSubmitting(true);
      try {
        const { user, session, is_new_user, profile_complete } = await loginWithGoogleIdToken(idToken);
        const seed = mapLoginUserToAuthMe(user);
        const meSeed = {
          ...seed,
          profile_complete: profile_complete ?? !is_new_user,
        };
        await persistPasskeyAuthResult(session, meSeed);
        if (!getAuthMeFromStore()) {
          await signOutAndSyncStore();
          throw new Error('Profil introuvable après connexion Google.');
        }
        navigate(resolvePostAuthHref(getAuthMeFromStore()), { replace: true });
      } catch (error) {
        setGoogleError(toFrenchGoogleAuthError(error));
      } finally {
        setGoogleSubmitting(false);
      }
    },
    [googleSubmitting, navigate],
  );

  return {
    finishGoogleSignIn,
    googleSubmitting,
    googleError,
    setGoogleError,
  };
}
