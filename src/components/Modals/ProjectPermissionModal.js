import { Button, Form, Input, Label, Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';
import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { sendProjectAccessEmail } from '../../network/emailCalls';
import projectAccessEmailHTML from '../../html/projectAccessEmailHTML';
import roleUpdateRequest from '../../html/roleUpdateRequest';
import PopUp from '../PopUp';
import error from '../../assets/images/error.png';
import success from '../../assets/images/success.png';
import { getAllSystemAdmin } from '../../network/UserProfileCalls';
import { getErrorMessage } from '../../network/networkRequests';
import { fontStyled } from '../../styledComponents/styledFont';
import { withTheme } from '@emotion/react';

class ProjectPermissionModal extends Component {
    constructor(props) {
        super(props);
        this.state = {
            name: '',
            email: '',
            subject: '',
            message: '',
            showWarning: false,
            openPopUp: false,
            image: '',
            popUpMessage: ''
        };
    }

    handelClick = async () => {
        let mailReceiver;
        let emailContent;
        const SystemAdminsEmail = [];
        const projectDetails = this.props.projectDetails;
        try {
            const admins = await getAllSystemAdmin();
            admins.forEach(SystemAdmin => {
                SystemAdminsEmail.push(SystemAdmin.email_address);
            });
        } catch (err) {
            console.error('Could not load the system admins:', err);
        }
        if (this.props.isRoleChanged) {
            mailReceiver = SystemAdminsEmail;
            emailContent = roleUpdateRequest(this.state.message, this.props.userName).body;
        } else {
            mailReceiver = projectDetails?.projectAdmins?.map(admin => admin.email) || [SystemAdminsEmail[0]];
            emailContent = projectAccessEmailHTML(projectDetails.name, this.state.message, mailReceiver, this.props.userName, this.props.userEmail)
                .body;
        }
        if (!this.state.message || !this.state.subject) {
            this.setState({ showWarning: 'true' });
            return;
        }
        const emailToSend = {
            userEmail: this.props.userEmail,
            projectAdminEmail: mailReceiver,
            emailSubject: this.state.subject,
            emailContent: emailContent
        };
        sendProjectAccessEmail(emailToSend)
            .then(() => {
                this.setState({ openPopUp: true, popUpMessage: 'Your request has been sent', image: success });
            })
            .catch(err => {
                this.setState({ openPopUp: true, popUpMessage: getErrorMessage(err), image: error });
            })
            .then(() => this.props.callback());
    };

    popUpClose = () => {
        this.setState({ openPopUp: false });
    };

    render() {
        const { theme } = this.props;
        return (
            <div>
                {this.state.openPopUp && (
                    <PopUp open={this.state.openPopUp} onClose={this.popUpClose} image={this.state.image} message={this.state.popUpMessage} />
                )}
                <Form onSubmit={this.handleSubmit}>
                    <Modal
                        style={{ width: '50%', maxWidth: '30%', height: '100%', maxHeight: '50%', fontFamily: fontStyled.fontFamily }}
                        isOpen={this.props.showDialog}
                        toggle={this.props.toggle}
                        autoFocus={false}
                    >
                        <ModalHeader style={{ backgroundColor: theme.palette.primary.main }} autoFocus={false}>
                            {this.props.title}
                        </ModalHeader>
                        <ModalBody
                            id="createProjectBody"
                            style={{ backgroundColor: 'whitesmoke', maxHeight: 'calc(100vh - 210px)', overflowY: 'auto' }}
                        >
                            <div style={{ display: 'auto', flexDirection: 'column', alignItems: 'left', marginTop: '10px' }}>
                                <Label
                                    for={'subject'}
                                    style={{ fontWeight: 'bold', textAlign: 'start', float: 'left', display: 'inline-block', width: '100px' }}
                                >
                                    Subject:
                                </Label>
                                <Input
                                    style={{ width: '70%', backgroundColor: 'lightgray' }}
                                    type="text"
                                    name="subject"
                                    placeholder="Enter subject"
                                    value={this.state.subject}
                                    onChange={event => this.setState({ subject: event.target.value })}
                                />
                            </div>
                            <div style={{ display: 'auto', flexDirection: 'column', alignItems: 'left', marginTop: '10px' }}>
                                <Label
                                    for={'message'}
                                    style={{ fontWeight: 'bold', textAlign: 'start', float: 'left', display: 'inline-block', width: '100px' }}
                                >
                                    Message:
                                </Label>
                                <Input
                                    style={{ width: '70%', backgroundColor: 'lightgray' }}
                                    type="textarea"
                                    name="message"
                                    placeholder="Enter Message"
                                    value={this.state.message}
                                    onChange={event => this.setState({ message: event.target.value })}
                                />
                            </div>
                        </ModalBody>
                        <ModalFooter style={{ backgroundColor: 'lightgray' }}>
                            <label htmlFor="finishButton" style={{ color: 'red', alignContent: 'right', display: this.state.showWarning ? 'block' : 'none' }}>
                                Subject and Message can not be empty
                            </label>
                            <Button id="finishButton" style={{ background: theme.palette.secondary.main }} onClick={this.handelClick} autoFocus={true}>
                                Submit
                            </Button>
                        </ModalFooter>
                    </Modal>
                </Form>
            </div>
        );
    }
}

ProjectPermissionModal.propTypes = {
    toggle: PropTypes.func.isRequired,
    showDialog: PropTypes.bool.isRequired,
    projectDetails: PropTypes.object,
    callback: PropTypes.func.isRequired,
    userEmail: PropTypes.string.isRequired,
    userName: PropTypes.string.isRequired,
    isRoleChanged: PropTypes.bool,
    title: PropTypes.string.isRequired
};

export default withTheme(ProjectPermissionModal);