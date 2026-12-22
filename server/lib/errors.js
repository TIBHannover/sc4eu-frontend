// Errors that the backend answers with a special "detail" object (HTTP status + { detail: { code, message, ... } }),
// see backend/utils/exceptions/auth_exceptions.py. The frontend recognises them by their "code".

export const ACCOUNT_DEACTIVATED = 'ACCOUNT_DEACTIVATED';

// same body as the backend sends
export const accountDeactivatedResponse = {
    detail: { code: ACCOUNT_DEACTIVATED, message: 'This account has been deactivated' }
};

/** True if a backend response body says that the account is deactivated. */
export const isAccountDeactivated = data => data?.detail?.code === ACCOUNT_DEACTIVATED;

/** Sends the "account deactivated" response (HTTP 403). */
export const sendAccountDeactivated = res => res.status(403).json(accountDeactivatedResponse);

export const EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED';

/** True if a backend response body says that the e-mail address of the user is not verified yet (detail: user_id, display_name). */
export const isEmailNotVerified = data => data?.detail?.code === EMAIL_NOT_VERIFIED;

/** Error response of this server: the HTTP status and the same body format as the backend ({ detail }). */
export const sendError = (res, status, detail) => res.status(status).json({ detail });

/**
 * Passes an error answer of the backend on (same status and detail); a missing or unexpected (non-error) answer
 * becomes a 502.
 */
export function sendUpstreamError(res, { status, data }, fallback) {
    const isError = status >= 400;
    return sendError(res, isError ? status : 502, (isError && data?.detail) || fallback);
}

/** Message of a backend error body ({ detail: '...' } or { detail: { message } }), or the fallback. */
export function upstreamErrorMessage(data, fallback) {
    const detail = data?.detail;
    if (typeof detail === 'string') {
        return detail;
    }
    return typeof detail?.message === 'string' ? detail.message : fallback;
}
