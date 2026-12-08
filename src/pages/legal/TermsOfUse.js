import React, { Component } from 'react';
import { withTheme } from '@emotion/react';
import { StyledImprintDiv, StyledImprintText, StyledLinkH5 } from 'styledComponents/styledComponents';
import { IS_VOCABULARY_INSTANCE } from 'constants/globalConstants';

const fullUrl = `${window.location.origin}${process.env.REACT_APP_PUBLIC_URL}`;
const infoSheetFile = IS_VOCABULARY_INSTANCE ? 'VDST_Info_Sheet.pdf' : 'OCP_Info_Sheet.pdf';

class TermsOfUse extends Component {
    render() {
        const { theme } = this.props;
        return (
            <div style={{ width: '100%', height: '100%', overflowY: 'auto' }}>
                <style>{`
                    .terms-list { list-style: none; padding-left: 0; counter-reset: section; }
                    .terms-list > li { counter-increment: section; position: relative; padding-left: 2.5em; }
                    .terms-list > li > h5 { margin-left: 0; }
                    .terms-list > li::before { content: counter(section) "."; position: absolute; left: 0; font-weight: bold; }
                    .terms-sublist { list-style: none; padding-left: 0; counter-reset: item; }
                    .terms-sublist > li { counter-increment: item; position: relative; padding-left: 2.5em; }
                    .terms-sublist > li::before { content: counter(section) "." counter(item); position: absolute; left: 0; }
                `}</style>
                <StyledImprintDiv>
                    <h3 style={{ textAlign: 'center', color: theme.palette.text.primary, fontWeight: 'bold', paddingBottom: '2%' }}>
                        Terms of Use for {IS_VOCABULARY_INSTANCE ? 'VDST' : 'Ontology Curation Portal (OCP)'}
                    </h3>
                    <StyledLinkH5>Status November 2026</StyledLinkH5>
                    <StyledImprintText>
                        The following Terms of Use apply to the use of the VDST service provided by TIB. In addition, the TIB Rules of Use (BenO)
                        apply{' '}
                        <a href="https://www.tib.eu/de/benutzungsordnung" style={{ color: theme.palette.primary.main }}>
                            (https://www.tib.eu/de/benutzungsordnung)
                        </a>
                        .
                        <br />
                    </StyledImprintText>
                    <ol className="terms-list">
                        <li>
                            <StyledLinkH5>Scope</StyledLinkH5>
                            <ul className="terms-sublist">
                                <li>
                                    <StyledImprintText>
                                        With {IS_VOCABULARY_INSTANCE ? 'VDST' : 'OCP'}, TIB provides a system to promote topic-oriented collaboration
                                        in the field of developing standardized vocabularies.
                                    </StyledImprintText>
                                </li>
                            </ul>
                        </li>
                        <li>
                            <StyledLinkH5>Registration and Admission</StyledLinkH5>
                            <ul className="terms-sublist">
                                <li>
                                    <StyledImprintText>
                                        {IS_VOCABULARY_INSTANCE
                                            ? 'During registration, applicants are obliged to provide truthful information.'
                                            : 'OCP does not require registration. Users may access the portal both as registered and as unregistered users. ' +
                                              'Unregistered users may access the public projects and make use of a wide range of the OCP functionalities. ' +
                                              'Certain functionalities are, however, reserved exclusively for registered users. These include the uploading of ontologies to the portal, ' +
                                              'the management of collaborators within projects, and the editing of project descriptions. Registration is therefore required in order to create ' +
                                              'or modify content on the OCP.'}
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        By registering, users agree to this user agreement and the processing of their data to the extent described in
                                        the Data Protection Information Sheet{' '}
                                        <a href={fullUrl + infoSheetFile} style={{ color: theme.palette.primary.main }}>
                                            ({fullUrl + infoSheetFile})
                                        </a>{' '}
                                        and the Privacy Policy{' '}
                                        <a href={`${process.env.REACT_APP_PUBLIC_URL}data-policy`} style={{ color: theme.palette.primary.main }}>
                                            ({fullUrl + 'data-policy'})
                                        </a>{' '}
                                        .
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        If this user agreement is updated, external individuals with a user ID (external users) will be informed of
                                        the changes by email two weeks in advance. By continuing to use the {IS_VOCABULARY_INSTANCE ? 'VDST' : 'OCP'}{' '}
                                        registered users declare their agreement with the changes.
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        There is no entitlement to access the {IS_VOCABULARY_INSTANCE ? 'VDST' : 'OCP'} portal. TIB reserves the right
                                        to refuse access or to block/delete it at its own discretion. In particular, a violation of this user
                                        agreement, a legal obligation, an official order by TIB to block access, or any other behavior that gives rise
                                        to the suspicion that the user is not suitable for using the system may lead to blocking/deletion.
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        All texts and files created by users in VDST are published under an open CC0 license{' '}
                                        <a href="https://creativecommons.org/publicdomain/zero/1.0/)" style={{ color: theme.palette.primary.main }}>
                                            (https://creativecommons.org/publicdomain/zero/1.0/))
                                        </a>
                                        .
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        TIB will delete accounts and all personal data of the user profile upon request, provided there are no
                                        statutory retention obligations. If the authorization to use expires, the user ID will be deleted and
                                        pseudonymized. Contributions created under the user ID may be retained under the pseudonym.
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        If third parties gain knowledge of your access data, immediately notify TIB at Portale.IT@tib.eu. The user ID
                                        will then be blocked and the password reset to prevent misuse by third parties.
                                    </StyledImprintText>
                                </li>
                            </ul>
                        </li>
                        <li>
                            <StyledLinkH5>Use</StyledLinkH5>
                            <ul className="terms-sublist">
                                <li>
                                    <StyledImprintText>
                                        {IS_VOCABULARY_INSTANCE
                                            ? 'The VDST system may only be used for the purposes for which the authorization to use was granted.'
                                            : 'Users can use the OCP service without registering. Registration is only necessary to access the functionalities reserved for registered users, as described above.'}
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        Users guarantee that published content does not violate applicable law or public policy, in particular that it
                                        does not constitute a criminal offense or administrative offense or infringe upon the rights of third parties
                                        (e.g., copyright, trademark, competition law), and that it does not contain insulting, discriminatory, racist,
                                        pornographic, or extremist content.
                                    </StyledImprintText>
                                </li>
                            </ul>
                        </li>
                        <li>
                            <StyledLinkH5>Rights and Obligations of TIB</StyledLinkH5>
                            <ul className="terms-sublist">
                                <li>
                                    <StyledImprintText>
                                        TIB assumes no liability that the service and its content will be available continuously, unchanged, and
                                        completely at all times, nor that they are up-to-date and free of editorial or technical errors. No liability
                                        is assumed for damages resulting from reliance on the content of the platform or its use.
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        As a rule, TIB is only liable for damages caused by intent or gross negligence. In the event of injury to
                                        life, body, or health, statutory provisions apply. Liability for damages resulting from the unauthorized use
                                        of password-protected logins by third parties is not assumed.
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        If there is concrete evidence of a violation of this user agreement, TIB is entitled to delete content,
                                        restrict the use of the services, or block the affected external user. When choosing a measure, the legitimate
                                        interests of the registered user will be taken into account, especially if there is evidence that the external
                                        user is not responsible for the violation.
                                    </StyledImprintText>
                                </li>
                            </ul>
                        </li>
                        <li>
                            <StyledLinkH5>Data Protection Regulations</StyledLinkH5>
                            <ul className="terms-sublist">
                                <li>
                                    <StyledImprintText>
                                        All users logged into the {IS_VOCABULARY_INSTANCE ? 'VDST' : 'OCP'} system have access to the contributions of
                                        all other users, including the names of the authors.
                                    </StyledImprintText>
                                </li>
                                <li>
                                    <StyledImprintText>
                                        When using the system, the principles of Art. 5 para. 1 DGSVO1 must be observed at all times. Personal data of
                                        other persons may only be processed if the data subject has given consent or if permitted by statutory
                                        regulations. The processing must be transparent to the data subject.{' '}
                                    </StyledImprintText>
                                </li>
                            </ul>
                        </li>
                    </ol>
                </StyledImprintDiv>
            </div>
        );
    }
}

export default withTheme(TermsOfUse);
