/**
 * Subdomain Discovery via crt.sh
 * Uses Certificate Transparency logs to find subdomains
 */

export interface SubdomainResult {
    subdomain: string;
    issuer: string;
    notBefore: string;
    notAfter: string;
}

const CRT_SH_API = 'https://crt.sh/';

/**
 * Discover subdomains for a given domain using Certificate Transparency logs
 */
export async function discoverSubdomains(domain: string): Promise<string[]> {
    try {
        // Remove protocol and path if present
        const cleanDomain = extractRootDomain(domain);

        // Query crt.sh API
        const url = `${CRT_SH_API}?q=%.${cleanDomain}&output=json`;

        const response = await fetch(url, {
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`crt.sh API error: ${response.status}`);
        }

        const data = await response.json();

        // Extract unique subdomains
        const subdomains = new Set<string>();

        if (Array.isArray(data)) {
            data.forEach((cert: any) => {
                if (cert.name_value) {
                    // Certificate can have multiple names (SANs)
                    const names = cert.name_value.split('\n');
                    names.forEach((name: string) => {
                        // Remove wildcard prefix
                        const cleanName = name.replace(/^\*\./, '');

                        // Only include subdomains of the target domain
                        if (cleanName.endsWith(cleanDomain) && cleanName !== cleanDomain) {
                            subdomains.add(cleanName);
                        }
                    });
                }
            });
        }

        return Array.from(subdomains).sort();
    } catch (error) {
        console.error('Subdomain discovery failed:', error);
        return [];
    }
}

/**
 * Extract root domain from URL or domain string
 */
function extractRootDomain(input: string): string {
    try {
        // Try to parse as URL
        const url = new URL(input.startsWith('http') ? input : `http://${input}`);
        return url.hostname;
    } catch {
        // If parsing fails, assume it's already a domain
        return input.replace(/^https?:\/\//, '').split('/')[0] ?? input;
    }
}

/**
 * Validate if a domain is a valid format
 */
export function isValidDomain(domain: string): boolean {
    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
    return domainRegex.test(domain);
}
