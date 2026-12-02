import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Alert, Box, Button, Link, TextField, Typography, useTheme } from '@mui/material';
import { updateUserPassword } from '../network/UserProfileCalls';
import { forgotPassword } from '../network/loginCalls';

const GENERIC_ERROR = 'Something went wrong, please try again later';

const fieldSx = { display: 'block', mb: 1.5, width: '100%', maxWidth: 320 };

/** Message of a failed request: the backend sends { success: false, reason }, the Express server { error }. */
const errorMessage = response => response?.reason || response?.error || response?.message || GENERIC_ERROR;

/**
 * "Change password" on the user's own profile page: the current password must be given, the new one twice.
 * "I forgot my password" sends the password reset e-mail to the user's address.
 */
const ChangePasswordSection = () => {
    const theme = useTheme();
    const userEmail = useSelector(state => state.auth.user?.userEmail);

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const passwordNotSameError = confirmNewPassword !== '' && newPassword.trim() !== confirmNewPassword.trim();
    const canSave = !loading && currentPassword !== '' && newPassword.trim() !== '' && !passwordNotSameError && confirmNewPassword !== '';

    const showResult = (isSuccess, message) => {
        setSuccess(isSuccess ? message : '');
        setError(isSuccess ? '' : message);
    };

    const clearResult = () => showResult(true, '');

    const handlePasswordUpdate = async () => {
        if (!canSave) {
            return;
        }
        setLoading(true);
        clearResult();
        try {
            const res = await updateUserPassword(currentPassword, newPassword.trim());
            if (res?.success) {
                showResult(true, 'Your password has been changed.');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmNewPassword('');
            } else {
                showResult(false, errorMessage(res));
            }
        } catch (err) {
            // non-2xx answers are rejected with the response body
            showResult(false, errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        if (!userEmail) {
            showResult(false, 'No e-mail address is known for your account.');
            return;
        }
        setLoading(true);
        clearResult();
        try {
            const res = await forgotPassword(userEmail.toLowerCase());
            if (res?.success === false || res?.error) {
                showResult(false, errorMessage(res));
            } else {
                showResult(true, res?.message || `An e-mail to reset your password has been sent to ${userEmail}.`);
            }
        } catch (err) {
            showResult(false, errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box component="section" sx={{ mt: 4, color: 'text.primary' }}>
            <Typography variant="h5" component="h2" gutterBottom>
                Change password
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                    {error}
                </Alert>
            )}
            {success && (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
                    {success}
                </Alert>
            )}

            <Typography variant="body1" sx={{ my: 1, fontWeight: 'bold' }}>
                Current password
            </Typography>
            <TextField
                size="small"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={event => setCurrentPassword(event.target.value)}
                sx={fieldSx}
                fullWidth
            />
            <Typography variant="body1" sx={{ my: 1, fontWeight: 'bold' }}>
                New password
            </Typography>
            <TextField
                size="small"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={event => setNewPassword(event.target.value)}
                sx={fieldSx}
                fullWidth
                error={passwordNotSameError}
            />
            <Typography variant="body1" sx={{ my: 1, fontWeight: 'bold' }}>
                New password again
            </Typography>
            <TextField
                size="small"
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={event => setConfirmNewPassword(event.target.value)}
                sx={fieldSx}
                fullWidth
                error={passwordNotSameError}
                helperText={passwordNotSameError ? 'New password is not the same as confirmed' : ''}
            />
            <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                    variant="contained"
                    onClick={handlePasswordUpdate}
                    disabled={!canSave}
                    sx={{ backgroundColor: theme.palette.secondary.main, color: theme.palette.secondary.contrastText }}
                >
                    Save new password
                </Button>
                <Link
                    component="button"
                    onClick={handleForgotPassword}
                    disabled={loading}
                    sx={{ color: theme.palette.primary.main, fontSize: '1.15rem' }}
                >
                    I forgot my password
                </Link>
            </Box>
        </Box>
    );
};

export default ChangePasswordSection;
