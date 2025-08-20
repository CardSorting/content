import { usePage } from '@inertiajs/react';

/**
 * Hook to get CSRF token from Inertia props
 * @returns {string} The CSRF token
 */
export function useCsrfToken() {
    const { csrf_token } = usePage().props;
    return csrf_token;
}

/**
 * Get CSRF token headers for fetch requests
 * @returns {Object} Headers object with CSRF token
 */
export function getCsrfHeaders() {
    const { csrf_token } = usePage().props;
    return {
        'X-CSRF-TOKEN': csrf_token,
    };
}
