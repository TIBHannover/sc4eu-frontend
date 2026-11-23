import { PORTAL_NAME } from '../config.js';

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes user data (e.g. the display name) so it cannot inject HTML into the e-mail. */
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => HTML_ESCAPES[char]);

/**
 * E-mail to the System Admins: a user asks for the full deletion of the profile and all contributions.
 * The account is already deactivated when this e-mail is sent.
 *
 * @param {object} user
 * @param {string} user.id
 * @param {string} user.name
 * @param {string} user.email
 */
export default function deletionRequestHtml({ id, name, email }) {
    return {
        subject: `${PORTAL_NAME}: profile deletion request, for user: ${name}`,
        body: `<body style="font-family: Helvetica, Arial, sans-serif; font-size: 16px; line-height: 24px;">
    <h2 style="margin: 0 0 16px;">Profile deletion request</h2>
    <p>A user requests the full deletion of the profile including all contributions (comments, votes, ...).
       The account has been deactivated: the user can no longer log in.</p>
    <table cellpadding="4" cellspacing="0" border="0">
        <tr><td><b>Name</b></td><td>${escapeHtml(name)}</td></tr>
        <tr><td><b>E-mail</b></td><td>${escapeHtml(email)}</td></tr>
        <tr><td><b>User id</b></td><td>${escapeHtml(id)}</td></tr>
    </table>
    <p style="color: #666; font-size: 14px;">Reply to ${email} to contact the user.</p>
</body>`
    };
}
