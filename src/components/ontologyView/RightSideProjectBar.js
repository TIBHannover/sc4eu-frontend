import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { getAllProjects } from '../../network/projectIndexing';
import { getAllUsers, getUserProjects } from '../../network/UserProfileCalls';
import { Scrollbars } from 'react-custom-scrollbars-2';
import ProjectSideBarCard from '../ProjectSideBarCard';
import {
    StyledRightSideProjectBarRootDiv,
    StyledHeadingDiv,
    StyledInfoDiv,
    StyledScrollbarDiv,
    StyledInfoSpan
} from 'styledComponents/styledComponents';
class RightSideProjectBar extends Component {
    constructor(props) {
        super(props);
        this.state = {
            title: props.title,
            results: [],
            flipflop: false,
            isLoading: true
        };
    }

    componentDidMount = async () => {
        try {
            await this.getProjectsFromBackend();
            await getAllUsers().then(allUsers => {
                const onlyProjectAdmins = [];
                allUsers.forEach(user => {
                    if (user.role === 'Project Admin' || user.role === 'System Admin') {
                        onlyProjectAdmins.push(user);
                    }
                });
                this.state.results.forEach(project => {
                    project.projectAdmins = [];
                    onlyProjectAdmins.forEach(projectAdmin => {
                        getUserProjects(projectAdmin.uuid)
                            .then(thisAdminProjects => {
                                if (thisAdminProjects.includes(project.uuid)) {
                                    project.projectAdmins.push({
                                        name: projectAdmin.display_name,
                                        email: projectAdmin.email_address
                                    });
                                }
                            })
                            .catch(error => console.error('Could not load the projects of the admin:', error));
                    });
                });
            });
        } catch (error) {
            console.error('Error in componentDidMount: ', error);
        }
    };

    componentDidUpdate = async (prevProps, prevState) => {
        try {
            if (prevProps.updateFlipFlop !== this.props.updateFlipFlop) {
                // this.setState({ initialRendering: false });
                await this.getProjectsFromBackend();
            }
            if (prevProps.user !== this.props.user) {
                await this.getProjectsFromBackend();
            }
        } catch (error) {
            console.error('Error in componentDidUpdate: ', error);
        }
    };

    getProjectsFromBackend = async () => {
        try {
            await getAllProjects().then(allProjects => {
                allProjects.reverse().forEach(singleProject => {
                    singleProject.unlock = singleProject.access_type === 'Public' || singleProject.access_type === 'public';
                    if (this.props.user) {
                        if (this.props.user.role === 'System Admin' || this.props.user.role === 'system admin') {
                            singleProject.unlock = true;
                        }
                        getUserProjects(this.props.user.userId)
                            .then(userProjectsUUID => {
                                userProjectsUUID.forEach(userProjectID => {
                                    if (singleProject.uuid === userProjectID) {
                                        singleProject.unlock = true;
                                    }
                                });
                                this.setState(prevState => ({ flipflop: !prevState.flipflop, isLoading: false }));
                            })
                            .catch(error => console.error('Could not load the projects of the user:', error));
                    }
                });
                this.getOnlySideBarProjects(allProjects).then(sortedSideBarProjects => {
                    this.setState({ results: sortedSideBarProjects });
                });

                // const sortProjects = [...allProjects].sort((p1, p2) => (p1.name.toLowerCase() > p2.name.toLowerCase() ? 1 : -1));
                // this.setState({ results: sortProjects });
            });
        } catch (e) {
            console.error('Failed to load projects from backend. Error: ', e);
        }
    };

    getOnlySideBarProjects = async allProjects => {
        const sideBarProjects = [];
        await allProjects.forEach(item => {
            if (item.unlock === false) {
                sideBarProjects.push(item);
            }
        });

        return [...sideBarProjects].sort((p1, p2) => (p1.name.toLowerCase() > p2.name.toLowerCase() ? 1 : -1));
    };

    //Personalized project view
    // getProjectsForUser = async admin => {
    //     return await getUserProjects(admin.uuid);
    // };

    render() {
        return (
            <StyledRightSideProjectBarRootDiv id="RightSidebarContainer" initialRendering={this.state.initialRendering}>
                <StyledHeadingDiv>
                    <h4 style={{ width: '100%', margin: '0 auto' }}>{this.state.title}</h4>
                </StyledHeadingDiv>
                <StyledInfoDiv>
                    <p style={{ padding: '10px 10px 5px 5px' }}>
                        {this.props.user ? (
                            <>Click on the email icon to request permission to a project you are interested to join</>
                        ) : (
                            <>Please log in to apply for approval for a project you are interested in.</>
                        )}
                    </p>
                </StyledInfoDiv>
                <StyledScrollbarDiv>
                    <Scrollbars style={{ borderTop: `0.01rem solid ${colorStyled.outline}` }}>
                        <div style={{ textAlign: 'left', marginRight: '1.5%' }}>
                            {this.state.results.length > 0 ? (
                                this.state.results.map(item => {
                                    if (item.unlock === false) {
                                        return (
                                            <ProjectSideBarCard
                                                key={'ProjectCard_' + item.name}
                                                inputData={item}
                                                callback={param => {
                                                    this.reloadAfterUpdate(param);
                                                }}
                                            />
                                        );
                                    } else {
                                        return null;
                                    }
                                })
                            ) : (
                                <StyledInfoSpan>No Available Projects</StyledInfoSpan>
                            )}
                        </div>
                    </Scrollbars>
                </StyledScrollbarDiv>
            </StyledRightSideProjectBarRootDiv>
        );
    }
}

RightSideProjectBar.propTypes = {
    title: PropTypes.string,
    user: PropTypes.oneOfType([PropTypes.object, PropTypes.number]),
    updateFlipFlop: PropTypes.bool.isRequired
};

const mapStateToProps = state => ({
    user: state.auth.user
});

export default connect(mapStateToProps)(RightSideProjectBar);
