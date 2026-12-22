// Acceptance of the terms and conditions after a login (SPA page "acceptTerms").
// The terms token (lib/tokens.js) says who the user is; only the explicit acceptance comes from the client.
import { Router } from 'express';
import { TERMS_VERSION } from '../config.js';
import { isTermsAccepted, TERMS_NOT_ACCEPTED } from '../lib/terms.js';
import { signLoginToken, verifyTermsToken } from '../lib/tokens.js';
import { sendError, sendUpstreamError } from '../lib/errors.js';
import { callUpstreamJson } from '../lib/upstream.js';

const EXPIRED = 'Your sign-in has expired or the terms and conditions have changed. Please sign in again.';
const TRY_AGAIN = 'Something went wrong please try again after some time';

/** Valid terms token issued for the current terms version, or null. */
function pendingAcceptance(token) {
    const pending = verifyTermsToken(token);
    return pending?.termsVersion === TERMS_VERSION ? pending : null;
}

export const termsRouter = Router();

// What the page shows: registration of a new account (with provider and e-mail) or acceptance of changed terms
termsRouter.post('/auth/terms/pending', (req, res) => {
    const pending = pendingAcceptance(req.body.token);
    if (!pending) {
        return sendError(res, 401, EXPIRED);
    }
    const { action, email, displayName, authType } = pending;
    return res.json(action === 'register' ? { action, email, displayName, provider: authType.replace(/^AUTH_/, '').toLowerCase() } : { action });
});

// The user accepted the terms: create the account (new OAuth user) or record the acceptance, then log in
termsRouter.post('/auth/terms/accept', async (req, res) => {
    const { token, accept } = req.body;
    const pending = pendingAcceptance(token);
    if (!pending) {
        return sendError(res, 401, EXPIRED);
    }
    if (!isTermsAccepted(accept)) {
        return sendError(res, 400, TERMS_NOT_ACCEPTED);
    }

    if (pending.action === 'register') {
        const { authType, email, displayName } = pending;
        const upstream = await callUpstreamJson('fastapi', {
            method: 'POST',
            path: '/users/register/',
            json: { auth_type: authType, email, displayName, terms_version: TERMS_VERSION }
        });
        return upstream.status === 201 && upstream.data ? res.json({ jwt: signLoginToken(upstream.data) }) : sendUpstreamError(res, upstream, TRY_AGAIN);
    }

    if (pending.action === 'accept') {
        const upstream = await callUpstreamJson('fastapi', {
            method: 'POST',
            path: '/users/accept_terms/',
            json: { user_id: pending.userId, terms_version: TERMS_VERSION }
        });
        return upstream.status === 200
            ? res.json({ jwt: signLoginToken({ user_id: pending.userId, bToken: pending.bToken }) })
            : sendUpstreamError(res, upstream, TRY_AGAIN);
    }

    return sendError(res, 401, EXPIRED);
});
