import { Cookies } from 'react-cookie';
import { store, history } from '../store';
import ROUTES from '../constants/routes';
import { ACCOUNT_DEACTIVATED } from '../constants/globalConstants';
import { CLOSE_AUTHENTICATION_DIALOG, RESET_AUTH } from '../redux/actions/types';

/**
 * Every request goes through this check: if the server answers that the account is deactivated (HTTP 403, code
 * ACCOUNT_DEACTIVATED), the user is signed out and sees the "account deactivated" page, wherever the request came from.
 */
const checkAccountDeactivated = async response => {
    if (response.status === 403) {
        const body = await response
            .clone()
            .json()
            .catch(() => null);
        if (body?.detail?.code === ACCOUNT_DEACTIVATED) {
            const cookies = new Cookies();
            cookies.remove('token', { path: process.env.REACT_APP_PUBLIC_URL });
            cookies.remove('token_expires_in', { path: process.env.REACT_APP_PUBLIC_URL });
            if (history.location.pathname !== ROUTES.ACCOUNT_DEACTIVATED) {
                history.push(ROUTES.ACCOUNT_DEACTIVATED);
            }
            store.dispatch({ type: CLOSE_AUTHENTICATION_DIALOG });
            store.dispatch({ type: RESET_AUTH });
        }
    }
    return response;
};

/** Adds "Authorization: Bearer <login token>" if the user is logged in (for raw fetch calls). */
export const withAuthHeader = (headers = {}) => {
    const token = new Cookies().get('token');
    return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
};

/** Message of a rejected request: the backend error body is { detail: '...' }. */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
    const detail = error?.detail;
    if (typeof detail === 'string') {
        return detail;
    }
    // some errors have a code and a message, e.g. { code: 'EMAIL_NOT_VERIFIED', message }
    return typeof detail?.message === 'string' ? detail.message : fallback;
};

export const plainGetRequest = (url, headers) => {
    return submitGetRequest(url, headers, false);
};

export const submitGetRequest = (url, headers, send_token = false) => {
    if (!url) {
        throw new Error('Cannot submit GET request. URL is null or undefined.');
    }
    const myHeaders = headers ? new Headers(headers) : {};
    if (send_token) {
        const cookies = new Cookies();
        const token = cookies.get('token') ? cookies.get('token') : null;
        if (token) {
            myHeaders.append('Authorization', `Bearer ${token}`);
        }
    }

    return new Promise((resolve, reject) => {
        fetch(url, {
            method: 'GET',
            headers: myHeaders
        })
            .then(checkAccountDeactivated)
            .then(response => {
                if (!response.ok) {
                    const error = new Error(`Error response. (${response.status}) ${response.statusText}`);
                    error.statusCode = response.status;
                    error.statusText = response.statusText;

                    // the backend error message ({ detail }), see getErrorMessage
                    response
                        .json()
                        .then(body => {
                            error.detail = body?.detail;
                        })
                        .catch(() => {})
                        .then(() => reject(error));
                } else if (response.status === 204) {
                    // HTTP 204 No Content success status
                    return resolve();
                } else {
                    const json = response.json();
                    if (json.then) {
                        json.then(resolve).catch(reject);
                    } else {
                        return resolve(json);
                    }
                }
            })
            .catch(reject);
    });
};
//
export const submitPostRequest = (url, headers, data, jsonStringify = true, send_token = true) => {
    if (!url) {
        throw new Error('Cannot submit POST request. URL is null or undefined.');
    }

    const myHeaders = new Headers(headers);

    if (send_token) {
        const cookies = new Cookies();
        const token = cookies.get('token') ? cookies.get('token') : null;
        if (token) {
            myHeaders.append('Authorization', `Bearer ${token}`);
        }
    }

    if (jsonStringify) {
        data = JSON.stringify(data);
    }

    return new Promise((resolve, reject) => {
        fetch(url, { method: 'POST', headers: myHeaders, body: data })
            .then(checkAccountDeactivated)
            .then(response => {
                if (!response.ok) {
                    const json = response.json();
                    const fallbackError = new Error(`Error response. (${response.status}) ${response.statusText}`);
                    if (json.then) {
                        json.then(reject, () => reject(fallbackError));
                    } else {
                        reject(fallbackError);
                    }
                } else if (response.status === 204) {
                    // HTTP 204 No Content success status
                    return resolve();
                } else {
                    const json = response.json();
                    if (json.then) {
                        json.then(resolve).catch(reject);
                    } else {
                        return resolve(json);
                    }
                }
            })
            .catch(reject);
    });
};

export const submitPutRequest = (url, headers, data, jsonStringify = true) => {
    if (!url) {
        throw new Error('Cannot submit PUT request. URL is null or undefined.');
    }

    const cookies = new Cookies();
    const token = cookies.get('token') ? cookies.get('token') : null;
    const myHeaders = new Headers(headers);
    if (token) {
        myHeaders.append('Authorization', `Bearer ${token}`);
    }

    if (jsonStringify) {
        data = JSON.stringify(data);
    }
    return new Promise((resolve, reject) => {
        fetch(url, { method: 'PUT', headers: myHeaders, body: data })
            .then(checkAccountDeactivated)
            .then(response => {
                if (!response.ok) {
                    const json = response.json();
                    if (json.then) {
                        json.then(reject);
                    } else {
                        reject(new Error(`Error response. (${response.status}) ${response.statusText}`));
                    }
                } else if (response.status === 204) {
                    // HTTP 204 No Content success status
                    return resolve();
                } else {
                    const json = response.json();
                    if (json.then) {
                        json.then(resolve).catch(reject);
                    } else {
                        return resolve(json);
                    }
                }
            })
            .catch(reject);
    });
};
//
// export const submitDeleteRequest = (url, headers, data) => {
//     if (!url) {
//         throw new Error('Cannot submit DELETE request. URL is null or undefined.');
//     }
//
//     const cookies = new Cookies();
//     const token = cookies.get('token') ? cookies.get('token') : null;
//     const myHeaders = new Headers(headers);
//     if (token) {
//         myHeaders.append('Authorization', `Bearer ${token}`);
//     }
//
//     return new Promise((resolve, reject) => {
//         fetch(url, { method: 'DELETE', headers: myHeaders, body: JSON.stringify(data) })
//             .then(response => {
//                 if (!response.ok) {
//                     reject(new Error(`Error response. (${response.status}) ${response.statusText}`));
//                 } else {
//                     return resolve();
//                 }
//             })
//             .catch(reject);
//     });
// };
