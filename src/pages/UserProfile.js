import React, { Component } from 'react';
import { Container } from 'reactstrap';
import { Checkbox, FormControlLabel, FormHelperText } from '@mui/material';
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import PropTypes from 'prop-types';
import { withTheme } from '@emotion/react';
import { connect } from 'react-redux';
import { withRouter } from 'react-router-dom';
import UserViewDetails from 'components/UserViewDetails';
import { onMatomoOptOutState, setMatomoOptOut } from 'utils/matomo';
import { getUserProfile } from '../network/UserProfileCalls';
import { getErrorMessage } from '../network/networkRequests';
import DeleteProfileSection from '../components/DeleteProfileSection';
import { resetAuth } from '../redux/actions/auth';
import AlertPopUp from '../components/ReusableComponents/AlertPopUp';

const MATOMO_OPT_OUT_TEXT = 'Exclude my visits from the Matomo usage statistics';
const MATOMO_OPT_OUT_HINT = 'Stored as a cookie in this browser only. Deleting your cookies turns the statistics on again.';

class UserProfile extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: true,
            data: null,
            isPopUpOpen: false,
            popError: '',
            // null until the Matomo tracker has loaded (it never loads if a blocker stops it)
            matomoOptedOut: null
        };
    }

    componentDidMount() {
        this.mounted = true;
        getUserProfile({ user: this.props.match.params.userId })
            .then(data => {
                this.setState({ loading: false, data: JSON.parse(data.body) });
            })
            .catch(error => {
                this.setState({ isPopUpOpen: true, loading: false, popError: getErrorMessage(error) });
            });
        onMatomoOptOutState(optedOut => {
            if (this.mounted) this.setState({ matomoOptedOut: optedOut });
        });
    }

    componentWillUnmount() {
        this.mounted = false;
    }

    isOwnProfile = () => {
        const ownId = this.props.user?.userId;
        return Boolean(ownId) && String(ownId).toLowerCase() === String(this.props.match.params.userId).toLowerCase();
    };

    handleOptOutChange = event => {
        const optOut = event.target.checked;
        setMatomoOptOut(optOut);
        this.setState({ matomoOptedOut: optOut });
    };

    handleAnonymized = async () => {
        this.props.history.push('/');
        window.location.reload();
        await this.props.resetAuth();
    };

    PopUpCallback = confirmed => {
        if (confirmed) {
            this.setState({ isPopUpOpen: false });
            this.props.history.push('/');
        }
    };

    handlePopUpClose = () => {
        this.setState({ isPopUpOpen: false });
        this.props.history.push('/');
    };

    render() {
        return (
            <Container>
                {this.state.loading && (
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '100vh'
                        }}
                    >
                        <h2 className="h5" style={{ textAlign: 'center' }}>
                            <span>
                                <Icon icon={faSpinner} spin />
                            </span>{' '}
                            Loading
                        </h2>
                    </div>
                )}

                {!this.state.loading &&
                    (this.state.data !== null ? (
                        <>
                            <UserViewDetails info={this.state.data} mode="read-only" />
                            {this.isOwnProfile() && this.state.matomoOptedOut !== null && (
                                <>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                sx={{
                                                    color: this.props.theme.palette.text.secondary,
                                                    '&.Mui-checked': { color: this.props.theme.palette.secondary.main }
                                                }}
                                                checked={this.state.matomoOptedOut}
                                                onChange={this.handleOptOutChange}
                                            />
                                        }
                                        label={MATOMO_OPT_OUT_TEXT}
                                        sx={{ color: this.props.theme.palette.text.primary }}
                                    />
                                    <FormHelperText sx={{ color: this.props.theme.palette.text.secondary, mt: 0, mb: 2 }}>
                                        {MATOMO_OPT_OUT_HINT}
                                    </FormHelperText>
                                </>
                            )}
                            {this.isOwnProfile() && <DeleteProfileSection onAccountClosed={this.handleAnonymized} />}
                        </>
                    ) : (
                        <AlertPopUp
                            bodyText={this.state.popError}
                            isOpen={this.state.isPopUpOpen}
                            onClose={this.handlePopUpClose}
                            isConfirm={confirmed => this.PopUpCallback(confirmed)}
                        />
                    ))}
            </Container>
        );
    }
}

UserProfile.propTypes = {
    match: PropTypes.shape({
        params: PropTypes.shape({
            userId: PropTypes.string.isRequired
        }).isRequired
    }).isRequired,
    history: PropTypes.object.isRequired,
    user: PropTypes.object,
    theme: PropTypes.object.isRequired,
    resetAuth: PropTypes.func.isRequired
};

const mapStateToProps = state => {
    return {
        user: state.auth.user
    };
};

const mapDispatchToProps = dispatch => ({
    resetAuth: () => dispatch(resetAuth())
});

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(withTheme(UserProfile)));
