import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    TextField,
    Typography,
    useTheme
} from '@mui/material';
import { anonymizeOwnProfile, requestProfileDeletion } from '../network/UserProfileCalls';
import AcceptDeclineDialog from './ReusableComponents/AcceptDeclineDialog';
import { StyledProfileActionGroup } from '../styledComponents/styledComponents';

/**
 * "Delete profile" on the user's own profile page: anonymize the profile right away, or ask the administrators for the
 * full deletion. Both end the account (it is deactivated), so the user is signed out afterwards (onAccountClosed).
 */
const DeleteProfileSection = ({ onAccountClosed }) => {
    const theme = useTheme();
    const displayName = useSelector(state => state.auth.user?.displayName) || '';

    const [anonymizeConfirmOpen, setAnonymizeConfirmOpen] = useState(false);
    const [deletionConfirmOpen, setDeletionConfirmOpen] = useState(false);
    const [confirmName, setConfirmName] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [closedMessage, setClosedMessage] = useState('');

    const nameConfirmed = displayName !== '' && confirmName.trim() === displayName;

    const handleAnonymize = async () => {
        setBusy(true);
        setError('');
        try {
            const res = await anonymizeOwnProfile();
            if (res && !res.error && res.success !== false) {
                setClosedMessage(
                    'Your profile has been anonymized. Your e-mail, password and user name were removed; your comments and votes remain. You will now be signed out.'
                );
            } else {
                setError(res?.error || res?.reason || 'Could not anonymize the profile');
            }
        } catch {
            setError('Could not anonymize the profile');
        } finally {
            setAnonymizeConfirmOpen(false);
            setBusy(false);
        }
    };

    const handleRequestDeletion = async () => {
        setBusy(true);
        setError('');
        try {
            const res = await requestProfileDeletion();
            if (res?.success) {
                setClosedMessage(`${res.message}. You will now be signed out.`);
            } else {
                setError(res?.message || res?.error || 'Something went wrong');
            }
        } catch {
            setError('Something went wrong');
        } finally {
            setDeletionConfirmOpen(false);
            setBusy(false);
        }
    };

    return (
        <Box component="section" sx={{ mt: 4, color: 'text.primary' }}>
            <Typography variant="h5" component="h2" gutterBottom>
                Delete profile
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                    {error}
                </Alert>
            )}

            <StyledProfileActionGroup elevation={0} accent={theme.palette.warning.main}>
                <Typography variant="h6" component="h3" color="warning.main" gutterBottom>
                    Anonymize profile
                </Typography>
                <Typography variant="body1" paragraph>
                    Your e-mail address, password and user name are removed immediately and cannot be restored. Your contributions (comments, votes)
                    are kept and shown as made by an anonymous user. You will be signed out.
                </Typography>
                <Button variant="outlined" color="warning" disabled={busy} onClick={() => setAnonymizeConfirmOpen(true)}>
                    Anonymize my profile
                </Button>
            </StyledProfileActionGroup>

            <StyledProfileActionGroup elevation={0} accent={theme.palette.error.main} filled>
                <Typography variant="h6" component="h3" color="error.main" gutterBottom>
                    Full deletion
                </Typography>
                <Typography variant="body1" paragraph>
                    Your account will be deactivated after your request. You will lose access to the service and your account.
                </Typography>
                <Typography variant="body2">Please provide your username in order to continue.</Typography>
                <Typography variant="body2" sx={{ my: 1 }}>
                    Your username:{' '}
                    <Box component="span" sx={{ fontWeight: 'bold' }}>
                        {displayName}
                    </Box>
                </Typography>
                <TextField
                    label="Username"
                    size="small"
                    autoComplete="off"
                    value={confirmName}
                    onChange={event => setConfirmName(event.target.value)}
                    InputLabelProps={{ sx: { color: 'text.secondary' } }}
                    sx={{ display: 'block', mb: 1.5, width: '100%', maxWidth: 320 }}
                    fullWidth
                />
                <Button variant="contained" color="error" disabled={busy || !nameConfirmed} onClick={() => setDeletionConfirmOpen(true)}>
                    Request full deletion
                </Button>
            </StyledProfileActionGroup>

            <AcceptDeclineDialog
                open={anonymizeConfirmOpen}
                onDecline={() => setAnonymizeConfirmOpen(false)}
                onAccept={handleAnonymize}
                title="Anonymize user"
                message={
                    <Typography variant="body2">
                        This permanently removes your e-mail, password and user name. Your comments and votes remain. This cannot be undone.
                    </Typography>
                }
                buttonDeclineText="Cancel"
                buttonAcceptText="Anonymize"
            />

            <AcceptDeclineDialog
                open={deletionConfirmOpen}
                onDecline={() => setDeletionConfirmOpen(false)}
                onAccept={handleRequestDeletion}
                title="Delete user"
                message={
                    <Typography variant="body2">
                        Your request is sent to the administrators and your account is deactivated immediately. You will lose access to the service
                        and your account.
                    </Typography>
                }
                buttonDeclineText="Cancel"
                buttonAcceptText="Request delete"
            />

            <Dialog open={closedMessage !== ''}>
                <DialogTitle>Account closed</DialogTitle>
                <DialogContent>
                    <DialogContentText>{closedMessage}</DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onAccountClosed} autoFocus>
                        OK
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

DeleteProfileSection.propTypes = {
    onAccountClosed: PropTypes.func.isRequired
};

export default DeleteProfileSection;
