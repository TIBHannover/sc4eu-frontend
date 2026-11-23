import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Paper, Typography, useTheme } from '@mui/material';
import ROUTES from '../constants/routes';

/**
 * Shown when the server answers with code ACCOUNT_DEACTIVATED: the user tried to log in (e-mail or OAuth) or used a
 * session of an account that was deactivated (deletion requested or anonymized). See network/networkRequests.js.
 */
const AccountDeactivated = () => {
    const theme = useTheme();

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 2, py: 6 }}>
            <Paper variant="outlined" sx={{ maxWidth: 560, p: 4, borderLeft: `6px solid ${theme.palette.error.main}` }}>
                <Typography variant="h5" component="h1" gutterBottom sx={{ color: theme.palette.error.main }}>
                    Account deactivated
                </Typography>
                <Typography variant="body1" paragraph sx={{ color: theme.palette.text.primary }}>
                    This account has been deactivated, so you can no longer sign in or use it. This happens when the deletion of the account was
                    requested or the profile was anonymized.
                </Typography>
                <Typography variant="body2" paragraph sx={{ color: theme.palette.text.primary }}>
                    If you think this is a mistake, please contact the administrators of this service.
                </Typography>
                <Button
                    variant="contained"
                    component={RouterLink}
                    to={ROUTES.HOME}
                    sx={{ backgroundColor: theme.palette.secondary.main, color: theme.palette.secondary.contrastText }}
                >
                    Go to the home page
                </Button>
            </Paper>
        </Box>
    );
};

export default AccountDeactivated;
