import React, { Component } from 'react';
import { Col, Container, FormGroup, Input, Label } from 'reactstrap';
import { Button } from '@mui/material';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { updateUserSettings } from '../network/UserProfileCalls';
import { redux_updateUserSettings } from '../redux/actions/auth';
import { withTheme } from '@emotion/react';
import UserAvatar from './ReusableComponents/UserAvatar';
import ChangePasswordSection from './ChangePasswordSection';

class UserViewDetails extends Component {
    constructor(props) {
        super(props);
        this.state = { loading: false };
    }

    createEditableEntryFor = (label, selector, obj) => {
        const { theme } = this.props;
        return (
            <FormGroup row>
                <Label for="exampleEmail" sm={2} style={{ color: theme.palette.text.primary }}>
                    {label}
                </Label>
                <Col sm={10} style={{ display: 'flex' }}>
                    <Input
                        placeholder={'placeholder for ' + label}
                        value={this.state[selector] !== undefined ? this.state[selector] : obj[selector]}
                        onChange={e => {
                            if (this.state[selector] === undefined) {
                                const newState = {};

                                if (e.target.value.length === 0) {
                                    newState[selector] = '';
                                } else {
                                    newState[selector] = obj[selector];
                                }
                                this.setState(newState);
                            } else {
                                const newState = {};
                                newState[selector] = e.target.value;
                                if (e.target.value.length === 0) {
                                    newState[selector] = '';
                                }
                                this.setState(newState);
                            }
                        }}
                    />
                    <Button
                        onClick={() => {
                            const newState = {};
                            newState[selector] = obj[selector];
                            this.setState(newState);
                        }}
                        sx={{
                            marginLeft: '10px',
                            backgroundColor: theme.palette.secondary.main,
                            color: theme.palette.secondary.contrastText,
                            '&:hover': { backgroundColor: `${theme.palette.secondary.main}1A`, color: theme.palette.secondary.main }
                        }}
                    >
                        Reset
                    </Button>
                    <Button
                        onClick={() => {
                            obj[selector] = this.state[selector];
                            const newState = {};
                            newState[selector] = obj[selector];
                            updateUserSettings(newState).catch(err => console.error('Could not update the settings:', err));
                            // okay for now
                            this.props.redux_updateUserSettings({ user: { displayName: obj[selector] } });
                            this.setState(newState);
                        }}
                        sx={{
                            marginLeft: '10px',
                            backgroundColor: theme.palette.secondary.main,
                            color: theme.palette.secondary.contrastText,
                            '&:hover': { backgroundColor: `${theme.palette.secondary.main}1A`, color: theme.palette.secondary.main }
                        }}
                    >
                        Save
                    </Button>
                </Col>
            </FormGroup>
        );
    };

    createTable = user => {
        const editableUserName = this.createEditableEntryFor('Display Name', 'name', user);

        return (
            <div>
                <ChangePasswordSection />
            </div>
        );
    };

    render() {
        const { theme } = this.props;
        const textStyle = { color: theme.palette.text.primary };
        return (
            <Container style={textStyle}>
                {!this.props.info.error && (
                    <>
                        <div style={{ padding: '10px', display: 'flex' }}>
                            <UserAvatar identifier={this.props.user?.userId} className="rounded-circle" size={80} id="TooltipExample" />
                            <h1 style={{ paddingLeft: '20px', paddingTop: '15px', ...textStyle }}>{this.props.info.user.name}</h1>
                        </div>
                        <hr style={{ borderColor: theme.palette.divider }} />
                        {this.props.mode === 'read-write' && <div>{this.createTable(this.props.info.user)}</div>}
                    </>
                )}
                {this.props.info.error && <h1 style={textStyle}>{this.props.info.error}</h1>}
            </Container>
        );
    }
}

const mapStateToProps = state => {
    return {
        user: state.auth.user
    };
};

const mapDispatchToProps = dispatch => ({
    redux_updateUserSettings: data => dispatch(redux_updateUserSettings(data))
});

UserViewDetails.propTypes = {
    info: PropTypes.object.isRequired,
    mode: PropTypes.string,
    theme: PropTypes.object.isRequired,
    redux_updateUserSettings: PropTypes.func.isRequired
};

export default connect(mapStateToProps, mapDispatchToProps)(withTheme(UserViewDetails));
