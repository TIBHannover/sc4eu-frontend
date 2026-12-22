import React, { Component } from 'react';
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { requestDashboard } from '../network/loginCalls';
import { getErrorMessage } from '../network/networkRequests';
import { getAllRoles } from '../network/UserProfileCalls';
import DashboardItem from '../components/DashboardItem';
import DashboardProjects from '../components/DashboardProjects';
import { getAllProjects } from '../network/projectIndexing';
import { Nav, NavItem, NavLink, TabContent, TabPane } from 'reactstrap';
import classnames from 'classnames';
import PropTypes from 'prop-types';
import { compose } from 'redux';
import { connect } from 'react-redux';
import AlertPopUp from '../components/ReusableComponents/AlertPopUp';
import { withRouter } from 'react-router-dom';
import { StyledTable } from 'styledComponents/styledComponents';
class Dashboard extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: true,
            users: undefined,
            userRoles: [],
            ontologies: [],
            projects: [],
            activeTab: '1',
            isPopUpOpen: false
        };
    }

    componentDidMount = async () => {
        this.getBackendData();
    };

    getBackendData = () => {
        // request dashboard content from Users
        requestDashboard()
            .then(userFromBackend => {
                //request user roles
                return getAllRoles().then(roles => {
                    const roleLabels = [];
                    roles.forEach(role => {
                        roleLabels.push({ value: role.role, label: role.role, roleId: role.role_id });
                    });
                    this.setState({ userRoles: roleLabels }, () => {
                        this.setState({ loading: false, users: userFromBackend });
                    });
                });
            })
            .catch(error => {
                this.setState({ isPopUpOpen: true, loading: false, users: { error: getErrorMessage(error, 'Could not load the users') } });
            });

        //request projects
        getAllProjects()
            .then(getProjectsFromBackend => {
                const projectsLabels = [];

                getProjectsFromBackend.forEach(project => {
                    projectsLabels.push({ value: project.name, label: project.name, projectUUID: project.uuid });
                });
                this.setState({ projects: projectsLabels });
            })
            .catch(error => console.error('Could not load the projects:', error));
    };

    dashBoardRowItem = () => {
        return this.state.users
            .filter(user => !user.anonymized_at)
            .map(rowItem => {
                return (
                    <DashboardItem
                        key={'row_item' + rowItem['uuid']}
                        userData={rowItem}
                        roleOptions={this.state.userRoles}
                        projects={this.state.projects}
                        callback={this.getBackendData}
                    />
                );
            });
    };

    PopUpCallback = confirmed => {
        if (confirmed || !this.state.isPopUpOpen) {
            this.props.history.push('/');
        }
    };

    handlePopUpClose = () => {
        this.setState({ isPopUpOpen: false });
        this.props.history.push('/');
    };

    renderUserDashboard = () => {
        if (this.state.users) {
            if (this.state.users.error) {
                return (
                    <AlertPopUp
                        bodyText={this.state.users.error}
                        isOpen={this.state.isPopUpOpen}
                        onClose={this.handlePopUpClose}
                        isConfirm={confirmed => this.PopUpCallback(confirmed)}
                    />
                );
            } else {
                return (
                    <div>
                        <div style={{ textAlign: 'center' }}>
                            <StyledTable bordered>
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Verified User</th>
                                        <th>Role</th>
                                        <th>User Projects</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>{this.dashBoardRowItem()}</tbody>
                            </StyledTable>
                        </div>
                    </div>
                );
            }
        }
    };

    renderAnonymizedUsers = () => {
        if (!Array.isArray(this.state.users)) {
            return null;
        }

        const anonymizedUsers = this.state.users
            .filter(user => user.anonymized_at)
            .sort((a, b) => new Date(b.anonymized_at) - new Date(a.anonymized_at));

        if (anonymizedUsers.length === 0) {
            return <p style={{ textAlign: 'center', marginTop: '1rem' }}>No anonymized users.</p>;
        }

        return (
            <div style={{ textAlign: 'center' }}>
                <StyledTable bordered>
                    <thead>
                        <tr>
                            <th>Pseudonym</th>
                            <th>User ID</th>
                            <th>Anonymized at</th>
                        </tr>
                    </thead>
                    <tbody>
                        {anonymizedUsers.map(user => (
                            <tr key={`anonymized_${user.uuid}`}>
                                <td>{user.display_name}</td>
                                <td>{user.uuid}</td>
                                <td>{new Date(user.anonymized_at).toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </StyledTable>
            </div>
        );
    };

    toggle = tab => {
        if (this.state.activeTab !== tab) {
            this.setState({
                activeTab: tab
            });
        }
    };

    render() {
        return (
            <div style={{ height: '100%', width: '100%', overflow: 'auto' }}>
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
                <Nav tabs style={{ alignContent: 'center', fontStyle: 'normal', cursor: 'pointer' }}>
                    <NavItem>
                        <NavLink
                            className={classnames({ active: this.state.activeTab === '1' })}
                            onClick={() => {
                                this.toggle('1');
                            }}
                        >
                            Projects
                        </NavLink>
                    </NavItem>
                    <NavItem hidden={this.props.user && this.props.user.role.toLowerCase() !== 'System ADMIN'.toLowerCase()}>
                        <NavLink
                            className={classnames({ active: this.state.activeTab === '2' })}
                            onClick={() => {
                                this.toggle('2');
                            }}
                        >
                            Users
                        </NavLink>
                    </NavItem>
                    <NavItem hidden={this.props.user && this.props.user.role.toLowerCase() !== 'System ADMIN'.toLowerCase()}>
                        <NavLink
                            className={classnames({ active: this.state.activeTab === '3' })}
                            onClick={() => {
                                this.toggle('3');
                            }}
                        >
                            Anonymized users
                        </NavLink>
                    </NavItem>
                </Nav>

                <TabContent activeTab={this.state.activeTab}>
                    <TabPane tabId="1">
                        <DashboardProjects currentUser={this.props.user} />
                    </TabPane>
                    <TabPane tabId="2">
                        <div>{!this.state.loading && this.renderUserDashboard()}</div>
                    </TabPane>
                    <TabPane tabId="3">
                        <div>{!this.state.loading && this.renderAnonymizedUsers()}</div>
                    </TabPane>
                </TabContent>

                {/*<div style={{ marginLeft: '1%', marginRight: '1%' }}>{!this.state.loading && this.renderDashboard()}</div>*/}
            </div>
        );
    }
}

Dashboard.propTypes = {
    user: PropTypes.oneOfType([PropTypes.object, PropTypes.number]),
    history: PropTypes.object.isRequired
};

const mapStateToProps = state => ({
    user: state.auth.user
});

export default compose(connect(mapStateToProps))(withRouter(Dashboard));
