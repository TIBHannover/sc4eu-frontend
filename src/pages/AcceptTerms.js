import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { withRouter } from 'react-router-dom';
import { Box, Button, Checkbox, CircularProgress, FormControlLabel, Paper, Typography } from '@mui/material';
import instance from '@instance/config';
import TermsText from 'components/Signin/TermsText';
import ROUTES from 'constants/routes';
import { acceptTerms, getPendingTerms } from 'network/loginCalls';
import { clearRedirectRoute, updateCookies } from 'redux/actions/auth';

const PROVIDER_NAMES = { github: 'GitHub', gitlab: 'GitLab', google: 'Google', sap: 'SAP', linkedin: 'LinkedIn' };
const TRY_AGAIN = 'Something went wrong please try again after some time';

/**
 * Explicit acceptance of the terms and conditions after a sign-in, reached with a terms token
 * (?token=...) instead of a login token: for a new account with an OAuth provider, and for
 * existing users who have not accepted the current terms. Nothing is stored before "Accept".
 */
const AcceptTerms = ({ location, history, redirectRoute, updateCookies, clearRedirectRoute }) => {
    const token = new URLSearchParams(location.search).get('token');
    const [pending, setPending] = useState(null);
    const [accepted, setAccepted] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(token ? '' : 'Your sign-in has expired. Please sign in again.');

    useEffect(() => {
        if (!token) {
            return;
        }
        getPendingTerms(token)
            .then(response => (response.error ? setError(response.error) : setPending(response)))
            .catch(() => setError(TRY_AGAIN));
    }, [token]);

    const handleAccept = async () => {
        setBusy(true);
        setError('');
        try {
            const response = await acceptTerms(token, accepted);
            if (response.jwt) {
                await updateCookies({ token: response.jwt });
                clearRedirectRoute();
                history.replace(redirectRoute || ROUTES.HOME);
                return;
            }
            setError(response.error || TRY_AGAIN);
        } catch {
            setError(TRY_AGAIN);
        }
        setBusy(false);
    };

    const handleDecline = () => {
        clearRedirectRoute();
        history.replace(ROUTES.HOME);
    };

    const isRegistration = pending?.action === 'register';

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <Paper sx={{ maxWidth: 700, width: '100%', p: 4 }}>
                <Typography variant="h5" component="h1" gutterBottom>
                    Terms and Conditions
                </Typography>
                {!pending && !error && <CircularProgress />}
                {pending && (
                    <>
                        <Typography sx={{ mb: 2 }}>
                            {isRegistration
                                ? `To create your ${instance.portalName} account with ${PROVIDER_NAMES[pending.provider] ?? pending.provider} ` +
                                  `(${pending.email}), please read and accept the terms and conditions.`
                                : `To continue using ${instance.portalName}, please read and accept the current terms and conditions.`}
                        </Typography>
                        <TermsText />
                        <FormControlLabel
                            sx={{ mt: 2 }}
                            control={<Checkbox checked={accepted} onChange={event => setAccepted(event.target.checked)} />}
                            label="I agree to the terms and conditions"
                        />
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            {isRegistration
                                ? 'If you decline, no account is created and no data is stored.'
                                : `If you decline, you will not be signed in and cannot use ${instance.portalName} with your account.`}
                        </Typography>
                    </>
                )}
                {error && (
                    <Typography color="error" sx={{ mt: 2 }}>
                        {error}
                    </Typography>
                )}
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 3 }}>
                    <Button variant="outlined" onClick={handleDecline} disabled={busy}>
                        {pending ? 'Decline' : 'Back to home'}
                    </Button>
                    {pending && (
                        <Button variant="contained" onClick={handleAccept} disabled={!accepted || busy}>
                            {isRegistration ? 'Accept and create account' : 'Accept and continue'}
                        </Button>
                    )}
                </Box>
            </Paper>
        </Box>
    );
};

AcceptTerms.propTypes = {
    location: PropTypes.object.isRequired,
    history: PropTypes.object.isRequired,
    redirectRoute: PropTypes.string,
    updateCookies: PropTypes.func.isRequired,
    clearRedirectRoute: PropTypes.func.isRequired
};

const mapStateToProps = state => ({
    redirectRoute: state.auth.redirectRoute
});

const mapDispatchToProps = dispatch => ({
    updateCookies: payload => dispatch(updateCookies(payload)),
    clearRedirectRoute: () => dispatch(clearRedirectRoute())
});

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(AcceptTerms));
