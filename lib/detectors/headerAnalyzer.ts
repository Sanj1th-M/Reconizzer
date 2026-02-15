/**
 * Security Header Analyzer
 * Analyzes HTTP security headers for missing or misconfigured protections
 */

import type { HeaderResult } from '../../types/scan';

export interface HeaderCheck {
    header: string;
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    recommendation: string;
}

const SECURITY_HEADERS: HeaderCheck[] = [
    {
        header: 'Content-Security-Policy',
        severity: 'high',
        recommendation: 'Implement CSP to mitigate XSS and data injection attacks'
    },
    {
        header: 'Strict-Transport-Security',
        severity: 'high',
        recommendation: 'Enable HSTS to enforce HTTPS and prevent downgrade attacks'
    },
    {
        header: 'X-Frame-Options',
        severity: 'medium',
        recommendation: 'Set X-Frame-Options to DENY or SAMEORIGIN to prevent clickjacking'
    },
    {
        header: 'X-Content-Type-Options',
        severity: 'medium',
        recommendation: 'Set to "nosniff" to prevent MIME type sniffing'
    },
    {
        header: 'Referrer-Policy',
        severity: 'low',
        recommendation: 'Configure referrer policy to prevent information leakage'
    },
    {
        header: 'Permissions-Policy',
        severity: 'info',
        recommendation: 'Use Permissions-Policy to control browser features'
    }
];

/**
 * Analyze security headers from response
 * Note: This function receives headers from the background script
 */
export function analyzeHeaders(
    responseHeaders: Record<string, string>
): HeaderResult[] {
    const results: HeaderResult[] = [];

    // Normalize header keys to lowercase for comparison
    const normalizedHeaders: Record<string, string> = {};
    Object.entries(responseHeaders).forEach(([key, value]) => {
        normalizedHeaders[key.toLowerCase()] = value;
    });

    // Check each security header
    SECURITY_HEADERS.forEach(check => {
        const headerKey = check.header.toLowerCase();
        const present = headerKey in normalizedHeaders;
        const value = normalizedHeaders[headerKey];

        results.push({
            header: check.header,
            present,
            value: value as string | undefined,
            severity: check.severity,
            recommendation: check.recommendation
        });
    });

    return results;
}

/**
 * Validate CSP header strength
 */
export function validateCSP(cspValue: string): {
    hasUnsafeEval: boolean;
    hasUnsafeInline: boolean;
    severity: 'good' | 'warning' | 'weak';
} {
    const hasUnsafeEval = cspValue.includes("'unsafe-eval'");
    const hasUnsafeInline = cspValue.includes("'unsafe-inline'");

    let severity: 'good' | 'warning' | 'weak' = 'good';

    if (hasUnsafeEval && hasUnsafeInline) {
        severity = 'weak';
    } else if (hasUnsafeEval || hasUnsafeInline) {
        severity = 'warning';
    }

    return {
        hasUnsafeEval,
        hasUnsafeInline,
        severity
    };
}

/**
 * Validate HSTS header strength
 */
export function validateHSTS(hstsValue: string): {
    maxAge: number | null;
    includesSubdomains: boolean;
    preload: boolean;
    severity: 'good' | 'warning' | 'weak';
} {
    const maxAgeMatch = hstsValue.match(/max-age=(\d+)/);
    const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1] ?? '0', 10) : null;
    const includesSubdomains = hstsValue.includes('includeSubDomains');
    const preload = hstsValue.includes('preload');

    let severity: 'good' | 'warning' | 'weak' = 'good';

    // HSTS max-age should be at least 1 year (31536000 seconds)
    if (maxAge === null || maxAge < 31536000) {
        severity = 'weak';
    } else if (!includesSubdomains) {
        severity = 'warning';
    }

    return {
        maxAge,
        includesSubdomains,
        preload,
        severity
    };
}
