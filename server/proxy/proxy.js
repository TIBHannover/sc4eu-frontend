// Generic proxy: registers every route of the table in ./routes.js on an Express router.
import { authMiddleware, forgetActiveAccount } from '../lib/auth.js';
import { sendError } from '../lib/errors.js';
import { callUpstream } from '../lib/upstream.js';
import { proxyRoutes } from './routes.js';

const IDENTITY_PARAMS = {
    'userId+token': auth => ({ userId: auth.userId, token: auth.bToken }),
    userId: auth => ({ userId: auth.userId }),
    token: auth => ({ token: auth.bToken })
};

const resolve = (value, req) => (typeof value === 'function' ? value(req) : value);

function upstreamRequest(route, req) {
    const method = route.upstreamMethod ?? route.method;
    const bodyMode = route.body ?? (['POST', 'PUT'].includes(route.method) ? 'json' : undefined);
    return {
        method,
        path: resolve(route.to, req),
        query: { ...route.query?.(req), ...IDENTITY_PARAMS[route.identity]?.(req.auth) },
        json: bodyMode === 'json' ? req.body ?? {} : resolve(bodyMode, req)
    };
}

/** Builds the client response body from the upstream response; undefined if the upstream sent no body. */
function shapeResponse(route, { status, text }) {
    if (route.response === 'text') {
        return text;
    }
    if (!text) {
        return undefined;
    }
    const data = JSON.parse(text);
    if (route.response === 'envelope') {
        // an error answer keeps its own body ({ detail }) so that the client can show the message
        return status < 400 ? { statusCode: status, body: text } : data;
    }
    if (route.response?.pick && status < 400 && data) {
        return Object.fromEntries(route.response.pick.map(field => [field, data[field]]));
    }
    return data;
}

function proxyHandler(route) {
    return async (req, res) => {
        let upstream;
        try {
            upstream = await callUpstream(route.target, upstreamRequest(route, req));
        } catch (error) {
            console.error(`${route.method} ${route.path} -> ${route.target}:`, error.message);
            return sendError(res, 502, 'The service is not available');
        }
        let body;
        try {
            body = shapeResponse(route, upstream);
        } catch {
            console.error(`${route.method} ${route.path} -> ${route.target}: the answer is not JSON`);
            return sendError(res, 502, 'Invalid answer of the service');
        }
        if (route.deactivates && upstream.status < 400) {
            forgetActiveAccount(route.deactivates(req)); // the token of the deactivated account must stop working at once
        }
        // The upstream HTTP status is passed on
        return body === undefined ? res.status(upstream.status).end() : res.status(upstream.status).json(body);
    };
}

/** Registers all proxy routes on the router. */
export function registerProxyRoutes(router, routes = proxyRoutes) {
    for (const route of routes) {
        router[route.method.toLowerCase()](route.path, ...authMiddleware(route.auth), proxyHandler(route));
    }
}
