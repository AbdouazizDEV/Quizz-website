import { Routes } from '@constants/Routes';
import type { AuthMeResponse } from '@sdk';
import { isAuthMeProfileComplete } from '@utils/profileCompleteness';

export function resolvePostAuthHref(me?: AuthMeResponse | null): string {
  if (me && !isAuthMeProfileComplete(me)) {
    return Routes.COMPLETE_ACCOUNT_TYPE;
  }
  return Routes.HOME;
}
