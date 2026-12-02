import ReactPiwik from 'react-piwik';

// Matomo's built-in opt-out: the tracker sets or removes the mtm_consent_removed cookie and checks it before sending anything.
// The opt-out belongs to the browser, not to the account, so it also works for visitors who are not logged in.

/**
 * Calls `callback(isOptedOut)` once the Matomo tracker has loaded.
 * A function pushed to the Matomo queue runs with the tracker as `this`; if a blocker stops the tracker, it never runs.
 */
export const onMatomoOptOutState = callback => {
    ReactPiwik.push([
        function() {
            callback(this.isUserOptedOut());
        }
    ]);
};

export const setMatomoOptOut = optOut => {
    ReactPiwik.push([optOut ? 'optUserOut' : 'forgetUserOptOut']);
};
