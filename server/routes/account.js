// Local accounts: registration, e-mail login, e-mail verification, password reset,
// and the "request project access" e-mail.
import { Router } from 'express';
import { PUBLIC_APP_URL, TERMS_VERSION } from '../config.js';
import { forgetActiveAccount, requireLogin } from '../lib/auth.js';
import { isAccountDeactivated, isEmailNotVerified, sendAccountDeactivated, sendError, sendUpstreamError } from '../lib/errors.js';
import { sendMail } from '../lib/mailer.js';
import { isTermsAccepted, loginOrTermsResponse, TERMS_NOT_ACCEPTED } from '../lib/terms.js';
import {
    consumePasswordResetToken,
    signEmailVerifyToken,
    signLoginToken,
    signPasswordResetToken,
    verifyEmailVerifyToken,
    verifyPasswordResetToken
} from '../lib/tokens.js';
import { callUpstreamJson } from '../lib/upstream.js';
import deletionRequestHtml from '../templates/deletionRequest.js';
import emailVerificationHtml from '../templates/emailVerification.js';
import passwordResetHtml from '../templates/passwordReset.js';

const TRY_AGAIN = 'Something went wrong please try again after some time';
const PASSWORD_CHANGED_MESSAGE = 'Password changed successfully';
const RESET_LINK_INVALID_MESSAGE = 'The password reset link is invalid, expired or has already been used. Please request a new one.';
const REGISTERED_MESSAGE =
    'Please Click on the link that has just been sent your email account to verify your email and complete the registration process.';
const VERIFY_FAILED_MESSAGE =
    'Email verification failed,  possibly the link is invalid or expired. To verify your account just sign in and you will ' +
    'get again verification email.';

/** URL of an SPA page with query parameters, e.g. appUrl('EmailVerify', { success: true }). */
const appUrl = (page, params) =>
    `${PUBLIC_APP_URL}${page}?` +
    Object.entries(params)
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&');

function sendVerificationMail({ userId, email, displayName, expiresIn }) {
    const link = `${PUBLIC_APP_URL}EmailVerify/${userId}/${signEmailVerifyToken(userId, expiresIn)}`;
    return sendMail({ to: email, subject: 'SC4EU Email Verification', html: emailVerificationHtml(link, displayName).body });
}

export const accountRouter = Router();

// Registration with e-mail: the terms must be accepted explicitly (checkbox sent as acceptTerms=true)
accountRouter.post('/users/register', async (req, res) => {
    const { displayName, username, password, acceptTerms } = req.body;
    if (!isTermsAccepted(acceptTerms)) {
        return sendError(res, 400, TERMS_NOT_ACCEPTED);
    }
    const upstream = await callUpstreamJson('fastapi', {
        method: 'POST',
        path: '/users/register/',
        json: { displayName, username, password, auth_type: 'AUTH_LOCAL', token: 'undefined', terms_version: TERMS_VERSION }
    });
    if (upstream.status !== 201 || !upstream.data) {
        return sendUpstreamError(res, upstream, 'Could not register user');
    }
    const user = upstream.data;
    const mailSent = await sendVerificationMail({ userId: user.user_id, email: username, displayName });
    return mailSent ? res.status(201).json({ jwt: signLoginToken(user), message: REGISTERED_MESSAGE }) : sendError(res, 500, TRY_AGAIN);
});

// E-mail login. Users who have not accepted the current terms get { termsToken } instead of { jwt }.
accountRouter.post('/auth/email', async (req, res) => {
    const { username, password } = req.body;
    const upstream = await callUpstreamJson('fastapi', {
        method: 'POST',
        path: '/users/login/',
        json: { username, password, auth_type: 'AUTH_LOCAL', token: 'undefined' }
    });
    const { status, data } = upstream;
    if (isAccountDeactivated(data)) {
        return sendAccountDeactivated(res);
    }
    if (isEmailNotVerified(data)) {
        // e-mail not verified yet: send a new verification link
        const { user_id: userId, display_name: displayName } = data.detail;
        const mailSent = await sendVerificationMail({ userId, email: username, displayName, expiresIn: '10h' });
        return mailSent ? res.status(403).json(data) : sendError(res, 500, TRY_AGAIN);
    }
    return status === 200 && data ? res.json(loginOrTermsResponse(data)) : sendUpstreamError(res, upstream, TRY_AGAIN);
});

// Link from the verification e-mail
accountRouter.get('/EmailVerify/:user_id/:token', async (req, res) => {
    const { user_id: userId, token } = req.params;
    if (!verifyEmailVerifyToken(token, userId)) {
        return res.redirect(appUrl('EmailVerify', { success: false, message: VERIFY_FAILED_MESSAGE }));
    }
    const { status } = await callUpstreamJson('fastapi', {
        method: 'POST',
        path: '/users/edit_email_valid/',
        json: { uuid: userId }
    });
    const verified = status === 204;
    return res.redirect(appUrl('EmailVerify', { success: verified, message: verified ? 'Email verified successfully' : 'Something went wrong' }));
});

accountRouter.post('/user/forgotPassword', async (req, res) => {
    const { email_address: email } = req.body;
    const upstream = await callUpstreamJson('fastapi', {
        method: 'POST',
        path: '/users/email_exists/',
        json: { email_address: email }
    });
    if (upstream.status !== 200 || !upstream.data) {
        return sendUpstreamError(res, upstream, TRY_AGAIN);
    }
    const user = upstream.data;
    if (!user.exists) {
        return sendError(res, 404, 'Email does not exist');
    }
    const link = `${PUBLIC_APP_URL}verifResetPassword/${user.user_id}/${signPasswordResetToken(user.user_id)}`;
    const mailSent = await sendMail({ to: email, subject: 'SC3 Password Reset', html: passwordResetHtml(link, user.display_name).body });
    return mailSent
        ? res.json({ message: 'Please Click on the link that has just been sent your email account to reset password.' })
        : sendError(res, 500, TRY_AGAIN);
});

// Link from the password-reset e-mail: checks the link, then opens the reset page with the token
accountRouter.get('/verifResetPassword/:user_id/:token', (req, res) => {
    const { user_id: userId, token } = req.params;
    if (verifyPasswordResetToken(token)?.userId !== userId) {
        return sendError(res, 400, 'password verification failed');
    }
    return res.redirect(appUrl('resetPassword', { success: true, token }));
});

// The user (taken from the reset token, not from the request) gets a new password; each link works once
accountRouter.post('/user/setNewPassword', async (req, res) => {
    const { token, password } = req.body;
    const reset = verifyPasswordResetToken(token);
    if (!reset) {
        return sendError(res, 400, RESET_LINK_INVALID_MESSAGE);
    }
    const upstream = await callUpstreamJson('fastapi', {
        method: 'POST',
        path: '/users/set_new_password/',
        json: { user_id: reset.userId, password }
    });
    if (upstream.status !== 204) {
        return sendUpstreamError(res, upstream, TRY_AGAIN);
    }
    consumePasswordResetToken(reset);
    return res.json({ message: PASSWORD_CHANGED_MESSAGE });
});

// "Request to become Project Admin": e-mail from the logged-in user to System Admins only
accountRouter.post('/auth/projectAccessEmail', requireLogin(), async (req, res) => {
    const { projectAdminEmail, emailSubject, emailContent } = req.body;
    try {
        const [{ data: admins }, { data: profile }] = await Promise.all([
            callUpstreamJson('fastapi', { path: '/users/getAllSystemAdmin/' }),
            callUpstreamJson('fastapi', { path: '/users/viewProfile/', query: { userId: req.auth.userId, token: req.auth.bToken } })
        ]);
        const adminEmails = new Set((Array.isArray(admins) ? admins : []).map(admin => admin.email_address));
        const to = [projectAdminEmail].flat().filter(email => adminEmails.has(email));
        if (to.length === 0 || !emailSubject) {
            return sendError(res, 400, 'A recipient and a subject are required');
        }
        const senderEmail = profile?.user?.email;
        const mailSent = await sendMail({ to, subject: String(emailSubject), html: emailContent, from: senderEmail, replyTo: senderEmail });
        return mailSent ? res.json({ message: 'Email have been sent successfully' }) : sendError(res, 500, TRY_AGAIN);
    } catch (error) {
        console.error('projectAccessEmail:', error.message);
        return sendError(res, 500, TRY_AGAIN);
    }
});

/** E-mail addresses of all System Admins. */
async function getSystemAdminEmails() {
    const { data: admins } = await callUpstreamJson('fastapi', { path: '/users/getAllSystemAdmin/' });
    return (Array.isArray(admins) ? admins : []).map(admin => admin.email_address).filter(Boolean);
}

/** Profile of the logged-in user (identity from the login JWT). */
async function getOwnProfile(auth) {
    const { data } = await callUpstreamJson('fastapi', { path: '/users/viewProfile/', query: { userId: auth.userId, token: auth.bToken } });
    return data?.user;
}

// "Request full deletion": the System Admins get an e-mail, then the account is deactivated (no login any more).
// Recipients and text are built here; the client sends nothing but its login token.
accountRouter.post('/user/requestDeletion', requireLogin(), async (req, res) => {
    try {
        const [adminEmails, profile] = await Promise.all([getSystemAdminEmails(), getOwnProfile(req.auth)]);
        if (adminEmails.length === 0 || !profile?.email) {
            return sendError(res, 500, TRY_AGAIN);
        }

        const user = { id: req.auth.userId, name: profile.name, email: profile.email };
        const { subject, body } = deletionRequestHtml(user);
        const mailSent = await sendMail({ to: adminEmails, subject, html: body, replyTo: user.email });
        if (!mailSent) {
            return sendError(res, 500, TRY_AGAIN); // nothing changed: the user can try again
        }

        const { status } = await callUpstreamJson('fastapi', { method: 'POST', path: '/users/request_deletion/', json: { userId: req.auth.userId } });
        if (status !== 204) {
            return sendError(res, 500, TRY_AGAIN);
        }
        forgetActiveAccount(req.auth.userId); // the token stops working now
        return res.json({ message: 'Your request has been sent to the administrators and your account has been deactivated' });
    } catch (error) {
        console.error('requestDeletion:', error.message);
        return sendError(res, 500, TRY_AGAIN);
    }
});
