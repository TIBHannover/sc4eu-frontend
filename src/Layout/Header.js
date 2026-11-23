import React, { Component } from 'react';
import ROUTES from '../constants/routes';
import { IS_VOCABULARY_INSTANCE } from '../constants/globalConstants';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { compose } from 'redux';
import { Link, Redirect, withRouter } from 'react-router-dom';
import { reverse } from 'named-urls';
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome';
import { faUser } from '@fortawesome/free-solid-svg-icons';
import { closeAuthDialog, firstLoad, openAuthDialog, resetAuth } from '../redux/actions/auth';
import greetingTime from 'greeting-time';
import SignInModal from '../components/Signin/SignInModal';
import { SettingsOutlined, LogoutOutlined, AccountCircleOutlined, DashboardCustomizeOutlined } from '@mui/icons-material';
import { NotificationToggle } from '../components/ReusableComponents/NotificationToggle';
import { NotificationManager } from '../utils/NotificationManager';
import LinkedInConsentBanner from '../components/ReusableComponents/LinkedInConsentBanner';
import { ThemeToggle } from 'components/ReusableComponents/ThemeToggle';
import {
    StyledHeaderRootDiv,
    StyledHeaderDiv,
    StyledRightSideDiv,
    StyledHeaderReactStrapButton,
    ButtonIcon,
    ButtonText,
    StyledAuthTooltip
} from '../styledComponents/styledComponents';
import UserAvatar from 'components/ReusableComponents/UserAvatar';
class Header extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isHomePageStyle: this.props.location.pathname === ROUTES.HOME,
            userTooltipOpen: false,
            redirectOnAuthAction: false,
            showNotificationPrompt: false
        };

        this.userPopup = React.createRef();
        this.logoutTimeoutId = null;
    }

    componentDidMount() {
        document.addEventListener('mousedown', this.handleClickOutside);
        if (this.props.user === 0 || !this.props.user?.displayName || !this.props.user?.gravatarId) {
            this.props.firstLoad();
        }
    }

    componentDidUpdate(prevProps) {
        if (this.props.location.pathname !== prevProps.location.pathname) {
            this.setState({
                isHomePageStyle: this.props.location.pathname === ROUTES.HOME
            });
        }
        if (this.state.redirectOnAuthAction) {
            this.setState({
                redirectOnAuthAction: false
            });
        }
    }

    componentWillUnmount() {
        if (this.logoutTimeoutId) {
            clearTimeout(this.logoutTimeoutId); // clear timeout
            this.logoutTimeoutId = null;
        }
        document.removeEventListener('mousedown', this.handleClickOutside);
    }

    toggleUserTooltip = () => {
        this.setState(prevState => ({
            userTooltipOpen: !prevState.userTooltipOpen
        }));
    };

    showDashboard = () => {
        if (
            this.props.user.role.toLowerCase() === 'System ADMIN'.toLowerCase() ||
            this.props.user.role.toLowerCase() === 'Project Admin'.toLowerCase()
        ) {
            return (
                <StyledHeaderReactStrapButton onClick={this.toggleUserTooltip} tag={Link} to={ROUTES.ADMIN_DASHBOARD}>
                    <ButtonIcon>
                        <DashboardCustomizeOutlined />
                    </ButtonIcon>
                    <ButtonText>Dashboard</ButtonText>
                </StyledHeaderReactStrapButton>
            );
        }
    };

    handleClickOutside = event => {
        if (this.userPopup.current && !this.userPopup.current.contains(event.target) && this.state.userTooltipOpen) {
            this.toggleUserTooltip();
        }
    };

    handleSignOut = async () => {
        await this.props.resetAuth();
        this.toggleUserTooltip();
        this.setState({
            redirectOnAuthAction: true
        });
        window.location.reload();
    };

    loginCallback = () => {
        this.props.closeAuthDialog();
    };

    render() {
        if (this.state.redirectOnAuthAction === true) {
            return <Redirect to="/" />;
        }

        // this shall be a nav bar in the end
        const greeting = greetingTime(new Date());

        return (
            <StyledHeaderRootDiv>
                {this.props.user?.userId && <NotificationManager user={this.props.user.userId} />}
                <StyledHeaderDiv>
                    <StyledRightSideDiv>
                        {this.props.user?.userId && <LinkedInConsentBanner userId={this.props.user.userId} />}
                        <ThemeToggle />
                        {this.props.user?.gravatarId ? (
                            <>
                                <NotificationToggle user={this.props.user.userId} />
                                <UserAvatar identifier={this.props.user.userId} className="rounded-circle" size={35} id="TooltipExample" />

                                <StyledAuthTooltip
                                    fade={false}
                                    trigger="click"
                                    innerClassName="clearfix"
                                    placement="bottom-end"
                                    isOpen={this.state.userTooltipOpen}
                                    target="TooltipExample"
                                    toggle={this.toggleUserTooltip}
                                    innerRef={this.userPopup}
                                >
                                    <div>
                                        <Link
                                            onClick={this.toggleUserTooltip}
                                            to={reverse(ROUTES.USER_PROFILE, { userId: this.props.user.userId })}
                                            className="user-profile-link"
                                        >
                                            <UserAvatar
                                                identifier={this.props.user.userId}
                                                className="rounded-circle"
                                                size={35}
                                                style={{ border: '3px solid #fff' }}
                                            />
                                        </Link>
                                    </div>
                                    <span style={{ fontSize: '14px', color: '#000000' }}>
                                        {greeting} {this.props.user.displayName}
                                    </span>
                                    <div className="user-details">
                                        {this.showDashboard()}
                                        <StyledHeaderReactStrapButton
                                            onClick={this.toggleUserTooltip}
                                            tag={Link}
                                            to={reverse(ROUTES.USER_PROFILE, { userId: this.props.user.userId })}
                                        >
                                            <ButtonIcon>
                                                <AccountCircleOutlined />
                                            </ButtonIcon>
                                            <ButtonText>Profile</ButtonText>
                                        </StyledHeaderReactStrapButton>

                                        <StyledHeaderReactStrapButton onClick={this.toggleUserTooltip} tag={Link} to={ROUTES.USER_SETTINGS}>
                                            <ButtonIcon>
                                                <SettingsOutlined />
                                            </ButtonIcon>
                                            <ButtonText>Settings</ButtonText>
                                        </StyledHeaderReactStrapButton>

                                        <StyledHeaderReactStrapButton onClick={this.handleSignOut}>
                                            <ButtonIcon>
                                                <LogoutOutlined />
                                            </ButtonIcon>
                                            <ButtonText>Sign out</ButtonText>
                                        </StyledHeaderReactStrapButton>
                                    </div>
                                </StyledAuthTooltip>
                            </>
                        ) : (
                            <StyledHeaderReactStrapButton
                                className="clearfix"
                                onClick={() => {
                                    this.props.openAuthDialog({
                                        action: 'signin',
                                        redirectRoute: IS_VOCABULARY_INSTANCE ? ROUTES.VOCABULARY_SUPPORT : this.props.location.pathname
                                    });
                                }}
                            >
                                <Icon className="mr-1" icon={faUser} /> Login
                            </StyledHeaderReactStrapButton>
                        )}
                    </StyledRightSideDiv>
                    <SignInModal callback={this.loginCallback} />
                </StyledHeaderDiv>
            </StyledHeaderRootDiv>
        );
    }
}

const mapStateToProps = state => ({
    dialogIsOpen: state.auth.dialogIsOpen,
    user: state.auth.user
});

const mapDispatchToProps = dispatch => ({
    openAuthDialog: payload => dispatch(openAuthDialog(payload)),
    closeAuthDialog: () => dispatch(closeAuthDialog()),

    firstLoad: () => dispatch(firstLoad()),
    resetAuth: () => dispatch(resetAuth())
});

Header.propTypes = {
    location: PropTypes.object.isRequired,
    openAuthDialog: PropTypes.func.isRequired,
    closeAuthDialog: PropTypes.func.isRequired,
    firstLoad: PropTypes.func.isRequired,
    resetAuth: PropTypes.func.isRequired,

    user: PropTypes.oneOfType([PropTypes.object, PropTypes.number])
};

export default compose(connect(mapStateToProps, mapDispatchToProps), withRouter)(Header);
