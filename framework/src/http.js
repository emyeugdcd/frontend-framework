/**
 * HTTP Client Module
 * A lightweight fetch wrapper for making HTTP requests
 */

/**
 * Creates an HTTP client instance with optional default configuration
 * @param {Object} options - Default configuration
 * @param {string} options.baseURL - Base URL for all requests
 * @param {Object} options.headers - Default headers
 * @param {number} options.timeout - Request timeout in milliseconds
 * @returns {Object} HTTP client instance
 */
export function createHTTPClient(options = {}) {
    const {
        baseURL = '',
        headers: defaultHeaders = {},
        timeout = 30000
    } = options;

    /**
     * Build full URL from base and path
     */
    function buildURL(path, params = {}) {
        let url = baseURL + path;
        
        // Handle query parameters
        const queryParams = new URLSearchParams(params).toString();
        if (queryParams) {
            url += (url.includes('?') ? '&' : '?') + queryParams;
        }
        
        return url;
    }

    /**
     * Create abort controller with timeout
     */
    function createAbortController(timeoutMs) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        
        return {
            signal: controller.signal,
            clear: () => clearTimeout(timeoutId)
        };
    }

    /**
     * Parse response based on content type
     */
    async function parseResponse(response) {
        const contentType = response.headers.get('content-type') || '';
        
        if (contentType.includes('application/json')) {
            return response.json();
        } else if (contentType.includes('text/')) {
            return response.text();
        } else if (contentType.includes('application/octet-stream')) {
            return response.blob();
        }
        
        // Try JSON first, fall back to text
        try {
            return await response.json();
        } catch {
            return response.text();
        }
    }

    /**
     * Make an HTTP request
     */
    async function request(method, path, options = {}) {
        const {
            params = {},
            body,
            headers = {},
            timeout: requestTimeout = timeout
        } = options;

        const url = buildURL(path, params);
        const { signal, clear } = createAbortController(requestTimeout);

        const fetchOptions = {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...defaultHeaders,
                ...headers
            },
            signal
        };

        // Add body for non-GET requests
        if (body && method !== 'GET') {
            fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
        }

        try {
            const response = await fetch(url, fetchOptions);
            clear();

            const data = await parseResponse(response);

            if (!response.ok) {
                const error = new Error(`HTTP Error: ${response.status} ${response.statusText}`);
                error.status = response.status;
                error.statusText = response.statusText;
                error.data = data;
                error.response = response;
                throw error;
            }

            return {
                data,
                status: response.status,
                statusText: response.statusText,
                headers: response.headers,
                ok: response.ok
            };
        } catch (error) {
            clear();
            
            if (error.name === 'AbortError') {
                const timeoutError = new Error(`Request timeout after ${requestTimeout}ms`);
                timeoutError.isTimeout = true;
                throw timeoutError;
            }
            
            throw error;
        }
    }

    /**
     * GET request
     */
    function get(path, options = {}) {
        return request('GET', path, options);
    }

    /**
     * POST request
     */
    function post(path, body, options = {}) {
        return request('POST', path, { ...options, body });
    }

    /**
     * PUT request
     */
    function put(path, body, options = {}) {
        return request('PUT', path, { ...options, body });
    }

    /**
     * PATCH request
     */
    function patch(path, body, options = {}) {
        return request('PATCH', path, { ...options, body });
    }

    /**
     * DELETE request
     */
    function del(path, options = {}) {
        return request('DELETE', path, options);
    }

    return {
        request,
        get,
        post,
        put,
        patch,
        delete: del
    };
}

/**
 * Default HTTP client instance (no base URL)
 */
export const http = createHTTPClient();

export default { createHTTPClient, http };
