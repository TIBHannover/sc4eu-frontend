import LoggedIn from './pages/loggedIn';
import AcceptTerms from './pages/AcceptTerms';
import Home from '@instance/Home';
import NotFound from './pages/NotFound';
import PageA from './pages/PageA';
import PageB from './pages/PageB';
import ServiceStatus from './pages/ServiceStatus';
import Dashboard from './pages/dashboard';
import UserProfile from './pages/UserProfile';
import UserSettings from './pages/UserSettings';

import ROUTES from './constants/routes';
import OntologyIndexing from './pages/OntologyIndexing';
import ViewOntology from './pages/ViewOntology';
import Documentation from './pages/Documentation';
import DataPolicy from './pages/DataPolicy';
import Imprint from './pages/Imprint';
import Partners from './pages/Partners';
import vocabulary_support from './pages/vocabulary_support';
import WebProtege from './pages/WebProtege';
import ProjectList from './pages/ProjectList';
import EmailVerify from './pages/EmailVerify';
import loginFailedRedirect from './pages/loginFailedRedirect';
import AccountDeactivated from './pages/AccountDeactivated';
import resetPassword from './pages/resetPassword';
import { EurostatPortal } from './components/eurostat/EutostatPortal';
import { BullWhipEffect } from './components/eurostat/BullWhipEffect';
import AnnotatorPage from './pages/AnnotatorPage';
import { MpcSurvey } from 'components/mpc-visualisation/MpcSurvey';
import TermsOfUse from 'pages/TermsOfUse';
import Accessibility from 'pages/Accessibility';
import License from 'pages/License';

const routes = [
    {
        path: ROUTES.HOME,
        exact: true,
        component: Home
    },
    {
        path: ROUTES.SERVICE_STATUS,
        exact: true,
        component: ServiceStatus
    },

    {
        path: ROUTES.ADMIN_DASHBOARD,
        exact: true,
        component: Dashboard
    },

    {
        path: ROUTES.WEBPROTEGE,
        exact: true,
        component: WebProtege
    },

    {
        path: ROUTES.MPC,
        exact: true,
        component: MpcSurvey
    },

    {
        path: ROUTES.EUROSTAT,
        exact: true,
        component: EurostatPortal
    },

    {
        path: ROUTES.EUROSTAT_BULLWHIP,
        exact: true,
        component: BullWhipEffect
    },

    {
        path: ROUTES.USER_PROFILE,
        exact: true,
        component: UserProfile
    },
    {
        path: ROUTES.USER_SETTINGS,
        exact: true,
        component: UserSettings
    },

    // DUmmY CASES TO CHECK HISTORY IN REDUX STATE
    {
        path: ROUTES.PAGEA,
        exact: true,
        component: PageA
    },

    {
        path: ROUTES.VIEW_ONTOLOGY,
        exact: true,
        component: ViewOntology
    },

    {
        path: ROUTES.PAGEB,
        exact: true,
        component: PageB
    },

    {
        path: ROUTES.LOGGED_IN,
        exact: true,
        component: LoggedIn
    },

    {
        path: ROUTES.ACCEPT_TERMS,
        exact: true,
        component: AcceptTerms
    },

    {
        path: ROUTES.ONTOLOGY,
        exact: true,
        component: OntologyIndexing
    },

    {
        path: ROUTES.PROJECT,
        exact: true,
        component: ProjectList
    },
    {
        path: ROUTES.Documentation,
        exact: true,
        component: Documentation
    },
    {
        path: ROUTES.DATA_POLICY,
        exact: true,
        component: DataPolicy
    },
    {
        path: ROUTES.Imprint,
        exact: true,
        component: Imprint
    },
    {
        path: ROUTES.ACCESSABILITY_STATEMENT,
        exact: true,
        component: Accessibility
    },
    {
        path: ROUTES.TERMS_OF_USE,
        exact: true,
        component: TermsOfUse
    },
    {
        path: ROUTES.LICENSE,
        exact: true,
        component: License
    },
    {
        path: ROUTES.PARTNERS,
        exact: true,
        component: Partners
    },
    {
        // Shares an explicit `key` with the other vocabulary_support routes below so that
        // react-router-config's renderRoutes() (which otherwise keys Routes by array index)
        // treats these as the SAME component instance across navigations instead of
        // unmounting/remounting it every time the URL moves between these 3 patterns.
        key: 'vocabulary_support',
        path: ROUTES.VOCABULARY_CONSENSUS,
        exact: true,
        component: vocabulary_support
    },
    {
        key: 'vocabulary_support',
        path: ROUTES.VOCABULARY_TERM,
        exact: true,
        component: vocabulary_support
    },
    {
        key: 'vocabulary_support',
        path: ROUTES.VOCABULARY_SUPPORT,
        exact: true,
        component: vocabulary_support
    },
    {
        path: ROUTES.ANNOTATOR,
        exact: true,
        component: AnnotatorPage
    },
    {
        path: ROUTES.EMAIL_VERIFY,
        exact: true,
        component: EmailVerify
    },
    {
        path: ROUTES.LOGIN_FAILED,
        exact: true,
        component: loginFailedRedirect
    },
    {
        path: ROUTES.ACCOUNT_DEACTIVATED,
        exact: true,
        component: AccountDeactivated
    },
    {
        path: ROUTES.RESET_PASSWORD,
        exact: true,
        component: resetPassword
    },

    {
        component: NotFound
    }
];

export default routes;
