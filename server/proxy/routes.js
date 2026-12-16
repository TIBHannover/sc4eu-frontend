// Route table for the generic proxy: every route through which the browser can reach the
// backend services. Anything not listed here is not reachable (the backend has no auth itself).
// Routes that need more than forwarding live in ../routes/*.js.
//
//   method, path    Express route (mounted under PUBLIC_PATH, e.g. /ocp)
//   target          'fastapi' | 'processing'
//   to              upstream path, or (req) => path
//   upstreamMethod  only if different from `method`
//   query           (req) => upstream query params from the client request; anything else is dropped
//   identity        added to the upstream query from the verified login JWT:
//                     'userId+token' -> userId & token (= bToken)   'userId' -> userId   'token' -> token
//   body            'json' (whole request body; default for POST/PUT) | (req) => object
//   auth            'public' | 'login' | [roles] | { selfOr: [roles] }   (see lib/auth.js)
//   response        'json' (default) | 'envelope' ({ statusCode, body: <raw text> }) | 'text' (raw text as JSON string)
//                   | { pick: [fields] }
//   passStatus      true: answer with the upstream HTTP status instead of 200 (unreachable upstream and denied access stay 200)
//   errors          bodies sent with HTTP 200 (existing API contract), merged over DEFAULT_ERRORS:
//                     upstream: unreachable/timeout/empty body   parse: body is not JSON
//                     denied: bad token or missing role          empty: upstream returned null/false
import { ROLES } from '../lib/auth.js';

const { SYSTEM_ADMIN, PROJECT_ADMIN } = ROLES;
const ADMINS = [SYSTEM_ADMIN, PROJECT_ADMIN];
const enc = encodeURIComponent;

export const DEFAULT_ERRORS = {
    upstream: { error: 'Something went wrong' },
    parse: { error: 'Something went wrong' },
    denied: { error: 'You dont have access to view this page' }
};

const NETWORK_ERROR = { error: 'Network Error' };
const NETWORK_ERROR_OCCURRED = { error: 'Network error occurred' };
const networkErrors = body => ({ upstream: body, parse: body });

export const proxyRoutes = [
    // ------------------------------------------------------------------ current user
    {
        method: 'GET',
        path: '/user/header',
        target: 'fastapi',
        to: '/users/header/',
        identity: 'userId+token',
        auth: 'login',
        response: { pick: ['displayName', 'userEmail', 'gravatarId', 'userId', 'role'] },
        errors: { ...networkErrors(NETWORK_ERROR), denied: { error: 'Invalid Token' }, empty: { error: 'Could not find user' } }
    },
    {
        method: 'GET',
        path: '/user/settings/',
        target: 'fastapi',
        to: '/users/viewProfile/',
        identity: 'userId+token',
        auth: 'login',
        response: 'envelope',
        errors: { ...networkErrors(NETWORK_ERROR), denied: { error: 'Invalid Token' }, empty: { error: 'Could not find user' } }
    },
    {
        method: 'PUT',
        path: '/user/updateSettings',
        target: 'fastapi',
        to: '/users/viewProfile/',
        upstreamMethod: 'POST',
        identity: 'userId+token',
        body: req => ({ username: req.body.username }),
        auth: 'login',
        response: 'envelope',
        errors: { ...networkErrors(NETWORK_ERROR), denied: { error: 'Could not update ' }, empty: { error: 'error while updating user settings' } }
    },
    {
        method: 'PUT',
        path: '/user/updateUserPassword',
        target: 'fastapi',
        to: '/users/updatePassword/',
        upstreamMethod: 'POST',
        identity: 'userId+token',
        passStatus: true,
        body: req => ({
            currentPassword: req.body.currentPassword,
            newPassword: req.body.newPassword
        }),
        auth: 'login',
        errors: { ...networkErrors(NETWORK_ERROR), denied: { error: 'Could not update password' }, empty: { error: 'error while updating password' } }
    },
    {
        // profile of any user; the backend adds private fields only if the token belongs to that user
        method: 'GET',
        path: '/user/viewProfile/',
        target: 'fastapi',
        to: '/users/viewProfile/',
        query: req => ({ userId: req.query.id }),
        identity: 'token',
        auth: 'login',
        response: 'envelope',
        errors: { ...networkErrors(NETWORK_ERROR), denied: NETWORK_ERROR, empty: { error: 'Could not find user' } }
    },
    {
        // self-service anonymization: the user id comes from the JWT, never from the client
        method: 'POST',
        path: '/user/anonymize',
        target: 'fastapi',
        to: '/users/delete/',
        upstreamMethod: 'GET',
        body: () => undefined,
        identity: 'userId',
        auth: 'login',
        errors: networkErrors(NETWORK_ERROR)
    },
    {
        method: 'GET',
        path: '/user/projects',
        target: 'fastapi',
        to: '/user/projects/',
        query: req => ({ userId: req.query.userId }),
        auth: { selfOr: ADMINS },
        errors: networkErrors(NETWORK_ERROR_OCCURRED)
    },
    {
        method: 'GET',
        path: '/user/projectsDetail',
        target: 'fastapi',
        to: '/user/projectsDetail/',
        identity: 'userId',
        auth: 'login',
        errors: networkErrors({ error: 'Network error occurred in userProjectDetail' })
    },

    // ------------------------------------------------------------------ admin dashboard / user management
    {
        // backend checks the role (requires_role) using the userId from the JWT
        method: 'GET',
        path: '/admin/dashboard',
        target: 'fastapi',
        to: '/admin/dashboard/',
        identity: 'userId+token',
        auth: 'login',
        errors: networkErrors(NETWORK_ERROR_OCCURRED)
    },
    {
        method: 'GET',
        path: '/roles/all',
        target: 'fastapi',
        to: '/roles/all/',
        identity: 'userId+token',
        auth: 'login',
        errors: networkErrors(NETWORK_ERROR_OCCURRED)
    },
    {
        method: 'GET',
        path: '/user/role',
        target: 'fastapi',
        to: '/user/role/',
        query: req => ({ userId: req.query.userId }),
        auth: ADMINS,
        errors: networkErrors(NETWORK_ERROR_OCCURRED)
    },
    {
        method: 'GET',
        path: '/project/usersDetail',
        target: 'fastapi',
        to: '/project/usersDetail/',
        query: req => ({ projectId: req.query.projectId }),
        auth: ADMINS,
        errors: networkErrors({ error: 'Network error occurred in projectUsersDetail' })
    },
    {
        method: 'GET',
        path: '/user/doesUserExist',
        target: 'fastapi',
        to: '/user/doesUserExist/',
        query: req => ({ emailId: req.query.email }),
        auth: ADMINS,
        errors: networkErrors(NETWORK_ERROR_OCCURRED)
    },
    {
        method: 'GET',
        path: '/user/deleteUser',
        target: 'fastapi',
        to: '/users/delete/',
        query: req => ({ userId: req.query.userId }),
        auth: [SYSTEM_ADMIN],
        errors: { ...networkErrors(NETWORK_ERROR), empty: { error: 'Could not find user' } }
    },
    {
        method: 'PUT',
        path: '/user/updateUserRole',
        target: 'fastapi',
        to: '/users/updateUserRole/',
        upstreamMethod: 'POST',
        identity: 'userId+token',
        body: req => ({ userId: req.body.userId, userRole: req.body.userRole }),
        auth: [SYSTEM_ADMIN],
        errors: { ...networkErrors(NETWORK_ERROR), denied: { error: 'Could not update ' }, empty: { error: 'error while updating user role' } }
    },
    {
        // @mention list in the vocabulary
        method: 'GET',
        path: '/users/all',
        target: 'fastapi',
        to: '/users/all/',
        auth: 'login',
        errors: networkErrors(NETWORK_ERROR_OCCURRED)
    },
    {
        // recipients for "request Project Admin" e-mails
        method: 'GET',
        path: '/user/getAllSystemAdmin',
        target: 'fastapi',
        to: '/users/getAllSystemAdmin/',
        auth: 'login',
        errors: { ...networkErrors(NETWORK_ERROR), empty: { error: 'Could not find system admin' } }
    },
    {
        method: 'PUT',
        path: '/project/addUser/',
        target: 'fastapi',
        to: '/project/addUser/',
        upstreamMethod: 'GET',
        identity: 'userId',
        query: req => ({ projectUuid: req.query.projectUuid, userUuid: req.query.userUuid }),
        auth: ADMINS,
        errors: { upstream: { error: 'Something went wrong in request' }, parse: { error: 'Something went wrong in response' } }
    },
    {
        method: 'PUT',
        path: '/project/unregisterUser/',
        target: 'fastapi',
        to: '/project/unregisterUser/',
        upstreamMethod: 'GET',
        identity: 'userId',
        query: req => ({ projectUuid: req.query.projectUuid, userUuid: req.query.userUuid }),
        auth: ADMINS,
        errors: { upstream: { error: 'Something went wrong in request' }, parse: { error: 'Something went wrong in response' } }
    },

    // ------------------------------------------------------------------ projects
    { method: 'GET', path: '/projectIndex', target: 'fastapi', to: '/projectIndex/', auth: 'public' },
    { method: 'POST', path: '/createProject', target: 'fastapi', to: '/create_new_project/', identity: 'userId+token', auth: ADMINS },
    { method: 'POST', path: '/editProject', target: 'fastapi', to: '/edit_project/', identity: 'userId+token', auth: ADMINS },
    { method: 'POST', path: '/deleteProject', target: 'fastapi', to: '/delete_project/', identity: 'userId+token', auth: ADMINS },

    // ------------------------------------------------------------------ ontologies
    {
        method: 'GET',
        path: '/ontologyIndex',
        target: 'fastapi',
        to: '/ontologyIndex/',
        query: req => ({ project_id: req.query.project_id }),
        auth: 'public'
    },
        {
        method: 'GET',
        path: '/allowed_upload_of_ontologies',
        target: 'fastapi',
        to: '/allows_upload/',
        identity: 'userId+token',
        auth: 'login',
        errors: { ...networkErrors({ result: false }), denied: { result: false } }
    },
    {
        method: 'GET',
        path: '/getOntologyById',
        target: 'fastapi',
        to: '/ontologyIndex/',
        query: req => ({ ontology_id: req.query.ontology_id }),
        auth: 'public'
    },
    {
        method: 'GET',
        path: '/getOntologyGitdata',
        target: 'fastapi',
        to: '/get_ontology_gitdata/',
        query: req => ({ ontology_id: req.query.ontology_id }),
        auth: 'public'
    },
    // any logged-in user may upload into Public projects
    { method: 'POST', path: '/uploadOntology', target: 'fastapi', to: '/upload_ontology/', identity: 'userId+token', auth: 'login' },
    { method: 'POST', path: '/updateOntology', target: 'fastapi', to: '/update_ontology/', identity: 'userId+token', auth: ADMINS },
    { method: 'POST', path: '/deleteOntology', target: 'fastapi', to: '/delete_ontology/', identity: 'userId+token', auth: ADMINS },
    { method: 'POST', path: '/initializeOntology', target: 'processing', to: '/initializeOntology/', auth: 'login', response: 'text' },

    // ------------------------------------------------------------------ vocabulary votes (FastAPI)
    { method: 'GET', path: '/getVotes', target: 'fastapi', to: '/votes', query: req => ({ status: req.query.status || undefined }), auth: 'login' },
    {
        method: 'GET',
        path: '/getTermVotes',
        target: 'fastapi',
        to: req => `/terms/${enc(req.query.term_uuid)}/votes`,
        query: req => ({ status: req.query.status || undefined }),
        auth: 'login'
    },
    { method: 'GET', path: '/getTermLastConsensus', target: 'fastapi', to: req => `/terms/consensus/${enc(req.query.term_uuid)}`, auth: 'login' },
    { method: 'GET', path: '/getTermOfTheWeek', target: 'fastapi', to: '/terms/ofTheWeek', auth: 'login' },
    { method: 'POST', path: '/newVote', target: 'fastapi', to: req => `/terms/${enc(req.body.term_uuid)}/votes`, auth: [SYSTEM_ADMIN] },
    {
        // TODO: user_name is chosen by the client (anyone can vote as someone else); set it from the logged-in user
        method: 'POST',
        path: '/updateVoteDecision',
        target: 'fastapi',
        upstreamMethod: 'PUT',
        to: req => `/terms/${enc(req.body.term_uuid)}/votes/${enc(req.body.vote_uuid)}`,
        auth: 'login'
    },
    {
        method: 'POST',
        path: '/closeConsensus',
        target: 'fastapi',
        upstreamMethod: 'PUT',
        to: req => `/terms/${enc(req.body.term_uuid)}/votes/${enc(req.body.vote_uuid)}/close`,
        auth: [SYSTEM_ADMIN]
    },

    // ------------------------------------------------------------------ push notifications (FastAPI)
    // TODO: subscribe's `username` is chosen by the client; set it from the logged-in user
    { method: 'POST', path: '/subscriber', target: 'fastapi', to: '/api/push/subscribe', auth: 'login' },
    { method: 'POST', path: '/unsubscriber', target: 'fastapi', to: '/api/push/unsubscribe', auth: 'login' },
    { method: 'POST', path: '/notifyNewComment', target: 'fastapi', to: '/api/push/notifyComments', auth: 'login' },
    { method: 'POST', path: '/notifyTermUpdate', target: 'fastapi', to: '/api/push/notifyTerms', auth: 'login' }
];
