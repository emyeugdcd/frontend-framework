/**
 * Router Module
 * Provides hash-based and history-based routing for single-page applications
 */

/**
 * Creates a new router instance
 * @param {Object} options - Router configuration
 * @param {Array} options.routes - Array of route definitions { path, component }
 * @param {string} options.mode - 'hash' (default) or 'history'
 * @returns {Object} Router instance
 */
export function createRouter(options = {}) {
    const { routes = [], mode = 'hash' } = options;
    
    let currentRoute = null;
    let currentParams = {};
    let onNavigateCallback = null;
    let isStarted = false;

    /**
     * Parse route path and extract parameter names
     * e.g., '/users/:id' -> { pattern: /^\/users\/([^/]+)$/, paramNames: ['id'] }
     */
    function parseRoute(path) {
        const paramNames = [];
        const pattern = path
            .replace(/\//g, '\\/')
            .replace(/:(\w+)/g, (_, paramName) => {
                paramNames.push(paramName);
                return '([^\\/]+)';
            });
        
        return {
            pattern: new RegExp(`^${pattern}$`),
            paramNames
        };
    }

    /**
     * Match a path against all routes
     */
    function matchRoute(path) {
        for (const route of routes) {
            const { pattern, paramNames } = parseRoute(route.path);
            const match = path.match(pattern);
            
            if (match) {
                const params = {};
                paramNames.forEach((name, index) => {
                    params[name] = match[index + 1];
                });
                
                return { route, params };
            }
        }
        
        // Check for wildcard/404 route
        const notFoundRoute = routes.find(r => r.path === '*');
        if (notFoundRoute) {
            return { route: notFoundRoute, params: {} };
        }
        
        return null;
    }

    /**
     * Get current path based on routing mode
     */
    function getCurrentPath() {
        if (mode === 'hash') {
            const hash = window.location.hash.slice(1); // Remove '#'
            return hash || '/';
        } else {
            return window.location.pathname || '/';
        }
    }

    /**
     * Handle route change
     */
    function handleRouteChange() {
        const path = getCurrentPath();
        const matched = matchRoute(path);
        
        if (matched) {
            currentRoute = matched.route;
            currentParams = matched.params;
            
            if (onNavigateCallback) {
                onNavigateCallback({
                    path,
                    route: currentRoute,
                    params: currentParams
                });
            }
        }
    }

    /**
     * Navigate to a new path
     */
    function navigate(path) {
        if (mode === 'hash') {
            window.location.hash = path;
        } else {
            window.history.pushState({}, '', path);
            handleRouteChange();
        }
    }

    /**
     * Go back in history
     */
    function back() {
        window.history.back();
    }

    /**
     * Go forward in history
     */
    function forward() {
        window.history.forward();
    }

    /**
     * Start listening for route changes
     */
    function start() {
        if (isStarted) return;
        isStarted = true;

        if (mode === 'hash') {
            window.addEventListener('hashchange', handleRouteChange);
            // Handle initial route
            if (!window.location.hash) {
                window.location.hash = '/';
            }
        } else {
            window.addEventListener('popstate', handleRouteChange);
        }
        
        // Trigger initial route
        handleRouteChange();
    }

    /**
     * Stop listening for route changes
     */
    function stop() {
        if (!isStarted) return;
        isStarted = false;

        if (mode === 'hash') {
            window.removeEventListener('hashchange', handleRouteChange);
        } else {
            window.removeEventListener('popstate', handleRouteChange);
        }
    }

    /**
     * Register callback for route changes
     */
    function onNavigate(callback) {
        onNavigateCallback = callback;
    }

    /**
     * Get current route info
     */
    function getCurrentRoute() {
        return {
            path: getCurrentPath(),
            route: currentRoute,
            params: currentParams
        };
    }

    /**
     * Create a link handler for declarative navigation
     */
    function createLink(path) {
        return (event) => {
            event.preventDefault();
            navigate(path);
        };
    }

    return {
        navigate,
        back,
        forward,
        start,
        stop,
        onNavigate,
        getCurrentRoute,
        createLink,
        get currentPath() {
            return getCurrentPath();
        },
        get currentParams() {
            return currentParams;
        }
    };
}

/**
 * Router component helper - creates a view based on current route
 */
export function Router({ router, routes, notFound }) {
    const { route, params } = router.getCurrentRoute();
    
    if (route && route.component) {
        return route.component({ params, router });
    }
    
    if (notFound) {
        return notFound({ router });
    }
    
    return null;
}

export default { createRouter, Router };
