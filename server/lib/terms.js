// Explicit acceptance of the terms and conditions.
// A login token is only issued to users who have accepted the current TERMS_VERSION. Everyone else
// (new OAuth users, existing users after a change of the terms) gets a short-lived terms token and
// must accept the terms on the SPA page "acceptTerms" first, see routes/terms.js.
import { TERMS_VERSION } from '../config.js';
import { signLoginToken, signTermsToken } from './tokens.js';

export const TERMS_NOT_ACCEPTED = 'You must accept the terms and conditions.';

/** True only for an explicit "yes" (JSON true or the form value "true"). */
export const isTermsAccepted = value => value === true || value === 'true';

/**
 * Response for a successful login with a backend user { user_id, bToken, terms_version }:
 * { jwt } if the current terms are accepted, otherwise { termsToken }.
 */
export function loginOrTermsResponse(user) {
    if (user.terms_version === TERMS_VERSION) {
        return { jwt: signLoginToken(user) };
    }
    return { termsToken: signTermsToken({ action: 'accept', userId: user.user_id, bToken: user.bToken }, TERMS_VERSION) };
}

/** Response for an OAuth user without an account: no account is created before the terms are accepted. */
export const registerTermsResponse = ({ authType, email, displayName }) => ({
    termsToken: signTermsToken({ action: 'register', authType, email, displayName }, TERMS_VERSION)
});
