import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, useTheme } from '@mui/material';
import PropTypes from 'prop-types';
import { SMALL_SCREEN_WIDTH } from '../../styledComponents/styledComponents';

const AcceptDeclineDialog = ({ open, onDecline, onAccept, title, message, buttonDeclineText = 'No', buttonAcceptText = 'Yes' }) => {
    const theme = useTheme();

    return (
        <Dialog
            open={open}
            onClose={onDecline}
            PaperProps={{
                sx: {
                    padding: 2,
                    [`@media (max-width:${SMALL_SCREEN_WIDTH})`]: {
                        width: '90vw',
                        maxWidth: '90vw',
                        minHeight: 'auto'
                    }
                }
            }}
        >
            <DialogTitle>{title}</DialogTitle>
            <DialogContent>
                <DialogContentText>{message}</DialogContentText>
            </DialogContent>
            <DialogActions sx={{ display: 'flex', justifyContent: 'left', marginLeft: 2, gap: 10 }}>
                <Button
                    onClick={onDecline}
                    variant="contained"
                    style={{ backgroundColor: theme.palette.secondary.main, color: theme.palette.secondary.contrastText }}
                >
                    {buttonDeclineText}
                </Button>
                <Button
                    onClick={onAccept}
                    variant="contained"
                    style={{ backgroundColor: theme.palette.secondary.main, color: theme.palette.secondary.contrastText }}
                >
                    {buttonAcceptText}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

AcceptDeclineDialog.propTypes = {
    open: PropTypes.bool.isRequired,
    onDecline: PropTypes.func.isRequired,
    onAccept: PropTypes.func.isRequired,
    title: PropTypes.string.isRequired,
    message: PropTypes.element.isRequired,
    buttonDeclineText: PropTypes.string.isRequired,
    buttonAcceptText: PropTypes.string.isRequired
};

export default AcceptDeclineDialog;
