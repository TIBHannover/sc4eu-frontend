import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { withTheme } from '@emotion/react';
import { Box, Button, Typography } from '@mui/material';
import { StyledDataProtectionDiv, StyledDataProtectionText } from 'styledComponents/styledComponents';
import { onMatomoOptOutState, setMatomoOptOut } from 'utils/matomo';
import { IS_VOCABULARY_INSTANCE } from 'constants/globalConstants';

class DataPolicy extends Component {
    state = {
        // null until the Matomo tracker has loaded (it never loads if a blocker stops it)
        matomoOptedOut: null
    };

    componentDidMount() {
        this.mounted = true;
        onMatomoOptOutState(optedOut => {
            if (this.mounted) this.setState({ matomoOptedOut: optedOut });
        });
    }

    componentWillUnmount() {
        this.mounted = false;
    }

    toggleMatomoOptOut = () => {
        const optOut = !this.state.matomoOptedOut;
        setMatomoOptOut(optOut);
        this.setState({ matomoOptedOut: optOut });
    };

    renderMatomoOptOut() {
        const { theme } = this.props;
        const { matomoOptedOut } = this.state;
        if (matomoOptedOut === null) return null;
        return (
            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2, mt: 1, mb: 3 }}>
                <Button variant={matomoOptedOut ? 'outlined' : 'contained'} color="secondary" onClick={this.toggleMatomoOptOut}>
                    {matomoOptedOut ? 'Allow Matomo statistics again' : 'Opt out of Matomo statistics'}
                </Button>
                <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
                    {matomoOptedOut
                        ? 'You are opted out: your visits are not recorded in this browser.'
                        : 'Your visits are currently included in the Matomo statistics.'}
                </Typography>
            </Box>
        );
    }

    render() {
        const { theme } = this.props;
        return (
            <StyledDataProtectionDiv>
                <h3 style={{ textAlign: 'center', paddingBottom: '2%', paddingTop: '1%', color: theme.palette.text.secondary, fontWeight: 'bold' }}>
                    Privacy Statement{' '}
                </h3>
                <StyledDataProtectionText>
                    Data protection is of high priority for the Technische Informationsbibliothek (TIB). As a general rule, the use of TIBʼs services
                    does not require the provision of any personal data. However, the processing of personal data may be required where a data subject
                    wants to use special services via the TIBʼs web pages, such as the Vocabulary Development Support Tool (VDST). Where the
                    processing of personal data is required and where there is no legal basis for such processing, we shall obtain the data subject's
                    consent.
                    <br />
                    <br />
                    The processing of personal data, such as for example the data subject's name, and email address shall always be carried out in
                    accordance with the General Data Protection Regulation (GDPR) and the state and institution-specific data protection rules and
                    regulations applicable to the TIB. This privacy statement serves to inform the public about the nature, scope and purpose of the
                    personal data we collect, use and process, as well as of the rights data subjects are entitled to.
                    <br />
                    <br />
                    Further information on data protection regarding the services of the German National Library of Science and Technology (TIB) can
                    be found in the
                    <a
                        href={
                            IS_VOCABULARY_INSTANCE
                                ? `${process.env.REACT_APP_PUBLIC_URL}VDST_Info_Sheet.pdf`
                                : `${process.env.REACT_APP_PUBLIC_URL}OCP_Info_Sheet.pdf`
                        }
                        style={{ color: theme.palette.primary.main }}
                    >
                        {' '}
                        data protection information sheet
                    </a>
                    .
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Name and address of the controller</h5>
                <StyledDataProtectionText>
                    The controller under data protection law shall be:
                    <br />
                    Technische Informationsbibliothek (TIB)
                    <br />
                    Welfengarten 1 B
                    <br />
                    30167 Hannover
                    <br />
                    Germany
                    <br />
                    Phone : +49 511 762-8989
                    <br />
                    Email :&nbsp;
                    <a href="https://www.tib.eu" style={{ color: theme.palette.primary.main }} target="_blank" rel="noreferrer">
                        www.tib.eu
                    </a>
                    <br />
                    Website :&nbsp;
                    <a href="https://www.tib.eu" style={{ color: theme.palette.primary.main }} target="_blank" rel="noreferrer">
                        www.tib.eu
                    </a>
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Name and address of the data protection officer</h5>
                <StyledDataProtectionText>
                    The data protection officer of the controller shall be:
                    <br />
                    Elke Brehm
                    <br />
                    Phone : +49 511 762-8138
                    <br />
                    Email : &nbsp;
                    <a href="mailto:datenschutz@tib.eu" style={{ color: theme.palette.primary.main }}>
                        datenschutz@tib.eu
                    </a>
                    <br />
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Postal Address :</h5>
                <StyledDataProtectionText>
                    Technische Informationsbibliothek (TIB)
                    <br />
                    data protection officer
                    <br />
                    Welfengarten 1 B
                    <br />
                    30167 Hannover
                    <br />
                    Germany
                    <br />
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Visiting Address:</h5>
                <StyledDataProtectionText>
                    TIB Conti-Campus
                    <br />
                    Königsworther Platz 1 B
                    <br />
                    30167 Hannover
                    <br />
                </StyledDataProtectionText>
                <StyledDataProtectionText>
                    Any data subject may contact our data protection officer directly regarding any and all questions and suggestions regarding data
                    protection at any time.
                    <br />
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Registration and User Account</h5>
                <StyledDataProtectionText>
                    {!IS_VOCABULARY_INSTANCE && (
                        <StyledDataProtectionText>
                            {' '}
                            Users may register to use Ontology Curation Portal, but they do not have to Projects, Ontologies, Annotator, MPC, Eurostat
                            could be used without registration.
                        </StyledDataProtectionText>
                    )}{' '}
                    Non-registered users cannot access the collaborative Vocabulary Service and can only navigate to publicly available informational
                    pages (Documentation, Terms of Use, Data Protection, Accessibility Statement, and Imprint). Non-registered users have no
                    possibility of providing any personal data.
                    <br />
                    Users must register in order to use the collaborative functionalities of the VDST. During the registration process, users must
                    actively accept the Terms of Use and confirm that they have read and taken note of the Data Protection Information Sheet as well
                    as this Privacy Statement before an account can be created.
                    <br />
                    Registration is possible with an email address and a personal password, or via external Single Sign-On (OAuth) identity providers
                    (GitHub, GitLab, Google, LinkedIn). When registering, personal data (username and email address) is collected in order to identify
                    and authenticate the user, manage role-based access control, display usernames in discussions and consensus records, and link
                    user-specific activities within the Information Hub. Services requiring authentication cannot be used without providing the
                    required data.
                    <br />
                    When registering with an email address, the email address is used to identify the account and to contact the user regarding
                    account-related matters. When logging in via an external OAuth provider, authentication data (such as username and email address)
                    is exchanged between the selected provider and the VDST for authentication purposes and processed in accordance with the privacy
                    policy of the respective provider.
                    <br />
                    The legal basis for the collection and processing of such data is the consent given by the user during registration (Art. 6 para.
                    1 lit. a GDPR) as well as the performance of tasks carried out in the public interest pursuant to § 3 of the Data Protection Act
                    of Lower Saxony (NDSG), Art. 6 para. 1 lit. e GDPR, §§ 2 and 14 of the Act on the German National Library of Science and
                    Technology Foundation, and the Terms of Use applicable to this service.
                    <br />
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Technical Infrastructure and Storage of Contributions</h5>
                <StyledDataProtectionText>
                    All software modules, user profiles, and terminology databases of the VDST are hosted exclusively on virtual Linux servers
                    operated by the TIB within a secured internal network segment without public external IP addresses. External access is routed
                    exclusively through the central TIB reverse proxy.
                    <br />
                    To ensure complete scientific traceability and transparency in terminology governance, all proposed terms, definitions, discussion
                    comments, reactions, and consensus votes are historized and recorded within the system’s timeline and TIB network internal Git
                    repositories. Please refrain from including sensitive personal data about yourself or third parties in free-text comments or term
                    descriptions.
                    <br />
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Cookies</h5>
                <StyledDataProtectionText>
                    The TIB websites use cookies. Cookies are text files that are placed and stored on a computer system via an Internet browser and
                    serve to render the offer of the TIB more user-friendly, effective and secure.
                    <br />
                    Most of the cookies used are so-called <q>session cookies</q>, which are automatically deleted at the end of the visit. Other
                    cookies remain stored on the user's terminal device until he or she deletes them. These cookies enable the TIB to recognise the
                    user's browser on his or her next visit.
                    <br />
                    Users can prevent and permanently object to the setting of cookies by TIB websites at any time by choosing the corresponding
                    settings of the Internet browser used. Furthermore, cookies already set can be deleted at any time with the Internet browser or by
                    other software programs. This is possible in all common Internet browsers. If the data subject deactivates the setting of cookies
                    in the Internet browser used, the TIB web pages may not function properly.
                    <br />
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Transmission of Data to Third Parties</h5>
                <StyledDataProtectionText>
                    Your personal data is not sold or transmitted to external third parties for commercial purposes. Data exchange with external
                    services occurs strictly within the following technical interfaces:
                    <ul>
                        <li>
                            <Typography variant="body1" sx={{ color: theme.palette.text.secondary }}>
                                OAuth Identity Providers (GitHub, GitLab, Google, LinkedIn): Exchange of authentication credentials (email address,
                                username) solely if the user chooses Single Sign-On for login.
                            </Typography>
                        </li>
                        <li>
                            <Typography variant="body1" sx={{ color: theme.palette.text.secondary }}>
                                Push Notification Services (Apple APNs, Google FCM, Web Push): Transmission of anonymized push tokens to deliver
                                browser or system notifications for @-mentions or system updates, provided push notifications are enabled by the user.
                            </Typography>
                        </li>
                        <li>
                            <Typography variant="body1" sx={{ color: theme.palette.text.secondary }}>
                                TIB Terminology Service: When querying suggestions during term creation, only the entered term label is transmitted;
                                no direct or indirect personal user data is shared.{' '}
                            </Typography>
                        </li>
                    </ul>
                </StyledDataProtectionText>
                {this.renderMatomoOptOut()}
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Cookies</h5>
                <StyledDataProtectionText>
                    The VDST uses cookies. Cookies are text files that are placed and stored on a computer system via an Internet browser to render
                    the offer more user-friendly, effective, and secure. The platform uses technically necessary session cookies to store user-session
                    information during an active login; these are automatically deleted at the end of the session.
                    <br />
                    Users can prevent and permanently object to the setting of cookies at any time by choosing the corresponding settings in the
                    Internet browser used. Furthermore, cookies already set can be deleted at any time via the browser. If the data subject
                    deactivates the setting of cookies, the VDST web application may not function properly.
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Web Analytics with Matomo (Opt-Out)</h5>
                <StyledDataProtectionText>
                    We use the open-source web analytics software Matomo (matomo.org) to store additional data about system usage and to statistically
                    analyze usage patterns in order to continuously optimize the VDST. TIB self-hosts Matomo on its own secure servers; no usage data
                    is merged with other data sources or shared with third parties.
                    <br />
                    Data collection is implemented in a privacy-friendly manner: IP addresses are anonymized prior to storage (the last two octets are
                    truncated), and user ID tracking is deactivated. Visitors can object to statistical tracking at any time (Opt-Out): an opt-out
                    cookie is placed in your browser, which prevents Matomo from storing usage data. When browser cookies are deleted, the opt-out
                    cookie is also deleted and the opt-out must be declared again on your next visit.
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>
                    Collection of General Data and Information (Server Logfiles)
                </h5>
                <StyledDataProtectionText>
                    Whenever a data subject accesses the VDST web pages, the TIB servers automatically collect general technical information in server
                    log files transmitted by your browser (such as browser type and version, operating system used, referrer URL, hostname,
                    anonymized/truncated IP address, and date/time of the server request). This data is required to ensure system stability and
                    security and is not merged with personal user profiles.
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Deletion Period and Blocking of Personal Data</h5>
                <StyledDataProtectionText>
                    The TIB processes and stores the data subject’s personal data only for the period necessary to achieve the purpose of
                    collaborative vocabulary development and in accordance with the GDPR and applicable statutory regulations.
                    <ul>
                        <li>
                            <Typography variant="body1" sx={{ color: theme.palette.text.secondary }}>
                                User Account & Registration Data: Users can delete their user account at any time, whereupon profile data (email
                                address, username) is removed from the active database without delay.
                            </Typography>
                        </li>
                        <li>
                            <Typography variant="body1" sx={{ color: theme.palette.text.secondary }}>
                                Content Data & Timeline: Because the system is designed for scientific traceability, historical term edits and
                                consensus records remain in the system. Upon account deletion, associated comments and voting contributions are
                                anonymized/pseudonymized so as not to distort the community's decision history. Should a user wish to have their
                                textual contributions completely deleted as well, they may send a corresponding request via email to
                                felix.engel@tib.eu.
                            </Typography>
                        </li>
                        <li>
                            <Typography variant="body1" sx={{ color: theme.palette.text.secondary }}>
                                Notification & Session Data: Deleted automatically after the session ends or when push notification services are
                                deactivated.{' '}
                            </Typography>
                        </li>
                    </ul>
                </StyledDataProtectionText>
                <h5 style={{ color: theme.palette.text.secondary, fontWeight: 'bold' }}>Rights of the Data Subject</h5>
                <StyledDataProtectionText>
                    You shall at any time be entitled to obtain information about the personal data stored about you in this service, its origin and
                    recipient, and the purpose of such data processing, as well as the right to rectification, erasure, or restriction of processing.
                    To the extent that processing is based on your consent, you have the right to withdraw that consent at any time with effect for
                    the future, as well as the right to object to processing where applicable and the right to data portability.
                    <br />
                    Furthermore, you have the right to lodge a complaint with the responsible supervisory authority: State Commissioner for Data
                    Protection of Lower Saxony (Landesbeauftragte für den Datenschutz Niedersachsen), Prinzenstraße 5, 30159 Hannover, Phone: +49 511
                    120-4500, Email: poststelle@lfd.niedersachsen.de.
                    <br />
                    You can contact us or our Data Protection Officer at any time for further questions regarding personal data.
                </StyledDataProtectionText>
            </StyledDataProtectionDiv>
        );
    }
}

DataPolicy.propTypes = {
    theme: PropTypes.object.isRequired
};

export default withTheme(DataPolicy);
