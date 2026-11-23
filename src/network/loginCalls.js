import {
    URL_FORGOT_PASSWORD,
    URL_LOGIN_VIA_GITHUB,
    URL_LOGIN_VIA_EMAIL,
    URL_REGISTER_VIA_EMAIL,
    URL_ADMIN_DASHBOARD,
    URL_SET_NEW_PASSWORD,
    URL_TERMS_ACCEPT,
    URL_TERMS_PENDING
} from '../constants/services';

import { plainGetRequest, submitGetRequest, submitPostRequest } from './networkRequests';

export const loginViaGithub = () => {
    // we use parameters from env.
    // todo: make flexible based on the env.file
    return plainGetRequest(URL_LOGIN_VIA_GITHUB, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
    });
};

export const loginViaEmail = (email, password) => {
    // we use parameters from env.
    const headers = {
        'Content-Type': 'application/x-www-form-urlencoded'
    };

    const data = {
        username: email,
        password
    };

    const formBody = Object.keys(data)
        .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(data[key]))
        .join('&');

    return submitPostRequest(URL_LOGIN_VIA_EMAIL, headers, formBody, false, false);
};

/** @param {boolean} acceptTerms explicit acceptance of the terms and conditions (checkbox) */
export const regsiterViaEmail = (displayName, email, password, acceptTerms) => {
    // we use parameters from env.
    const headers = {
        'Content-Type': 'application/x-www-form-urlencoded'
    };

    const data = {
        displayName,
        username: email,
        password,
        acceptTerms: acceptTerms === true
    };

    const formBody = Object.keys(data)
        .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(data[key]))
        .join('&');

    return submitPostRequest(URL_REGISTER_VIA_EMAIL, headers, formBody, false, false);
};

/** What the terms token from the sign-in stands for: { action: 'register', provider, email, displayName } | { action: 'accept' } | { error } */
export const getPendingTerms = token => submitPostRequest(URL_TERMS_PENDING, { 'Content-Type': 'application/json' }, { token }, true, false);

/** Accepts the terms for the terms token; resolves to { jwt } (login token) or { error }. */
export const acceptTerms = (token, accept) =>
    submitPostRequest(URL_TERMS_ACCEPT, { 'Content-Type': 'application/json' }, { token, accept: accept === true }, true, false);

export const forgotPassword = email_address => {
    // we use parameters from env.
    const headers = {
        'Content-Type': 'application/x-www-form-urlencoded'
    };

    const data = {
        email_address
    };
    const formBody = Object.keys(data)
        .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(data[key]))
        .join('&');

    return submitPostRequest(URL_FORGOT_PASSWORD, headers, formBody, false, false);
};

/** @param {string} token reset token from the password-reset e-mail link */
export const setNewPassword = (token, password) => {
    const headers = {
        'Content-Type': 'application/x-www-form-urlencoded'
    };

    const data = {
        token,
        password
    };
    const formBody = Object.keys(data)
        .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(data[key]))
        .join('&');

    return submitPostRequest(URL_SET_NEW_PASSWORD, headers, formBody, false, false);
};

export const requestDashboard = () => {
    const headers = {
        'Content-Type': 'application/json'
    };

    return submitGetRequest(URL_ADMIN_DASHBOARD, headers, true);
};
