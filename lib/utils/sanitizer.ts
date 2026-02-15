/**
 * DOMPurify Sanitization Wrapper
 * Prevents XSS by sanitizing all rendered HTML content
 */

import DOMPurify from 'dompurify';

/**
 * Sanitize HTML string to prevent XSS
 */
export function sanitizeHTML(dirty: string): string {
    return DOMPurify.sanitize(dirty, {
        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'code', 'pre'],
        ALLOWED_ATTR: ['href', 'target', 'rel']
    });
}

/**
 * Sanitize text only (strips all HTML)
 */
export function sanitizeText(dirty: string): string {
    return DOMPurify.sanitize(dirty, {
        ALLOWED_TAGS: [],
        ALLOWED_ATTR: []
    });
}

/**
 * Sanitize and return as React safe object
 */
export function createSafeHTML(dirty: string): { __html: string } {
    return {
        __html: sanitizeHTML(dirty)
    };
}
