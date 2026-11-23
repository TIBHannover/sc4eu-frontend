// Errors with a fixed response format that the frontend recognises by their "code" (same as backend/errors.py):
//   { "success": false, "code": "ACCOUNT_DEACTIVATED", "error": "This account has been deactivated" }

export const ACCOUNT_DEACTIVATED = 'ACCOUNT_DEACTIVATED';

export const accountDeactivatedResponse = {
    success: false,
    code: ACCOUNT_DEACTIVATED,
    error: 'This account has been deactivated'
};

/** True if a backend response body says that the account is deactivated. */
export const isAccountDeactivated = data => data?.code === ACCOUNT_DEACTIVATED;

/** Sends the "account deactivated" response (HTTP 403). */
export const sendAccountDeactivated = res => res.status(403).json(accountDeactivatedResponse);
