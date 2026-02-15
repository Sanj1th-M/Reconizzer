import { safeRegex, extractVersion } from './safeRegex';

export interface DetectionResult {
    name: string;
    version?: string | undefined;
    confidence: number;
}

/**
 * Scans a single Meta tag.
 */
function scanSingleMeta(meta: HTMLMetaElement, database: Record<string, any>): DetectionResult[] {
    const findings: DetectionResult[] = [];
    const name = meta.getAttribute('name')?.toLowerCase();
    const property = meta.getAttribute('property')?.toLowerCase();
    const content = meta.getAttribute('content') || '';

    for (const [techName, tech] of Object.entries(database)) {
        if (!tech.meta) continue;

        for (const [metaKey, pattern] of Object.entries(tech.meta)) {
            if ((name === metaKey.toLowerCase() || property === metaKey.toLowerCase())) {
                const patternStr = typeof pattern === 'string' ? pattern : (pattern as any).regex;
                const parsed = safeRegex(patternStr);
                if (parsed && parsed.regex.test(content)) {
                    const version = parsed.versionTemplate ? extractVersion(content, parsed.regex, parsed.versionTemplate) : undefined;
                    findings.push({ name: techName, version, confidence: 100 });
                }
            }
        }
    }
    return findings;
}

/**
 * Scans a single Script tag.
 */
function scanSingleScript(script: HTMLScriptElement, database: Record<string, any>): DetectionResult[] {
    const findings: DetectionResult[] = [];
    const src = script.getAttribute('src') || '';
    if (!src) return [];

    for (const [techName, tech] of Object.entries(database)) {
        if (!tech.scriptSrc) continue;

        const patterns = Array.isArray(tech.scriptSrc) ? tech.scriptSrc : [tech.scriptSrc];
        for (const patternStr of patterns) {
            const parsed = safeRegex(typeof patternStr === 'string' ? patternStr : (patternStr as any).regex);
            if (parsed && parsed.regex.test(src)) {
                const version = parsed.versionTemplate ? extractVersion(src, parsed.regex, parsed.versionTemplate) : undefined;
                findings.push({ name: techName, version, confidence: 100 });
                break;
            }
        }
    }
    return findings;
}

/**
 * Scans generic DOM selectors from the database.
 */
function scanSelectors(database: Record<string, any>): DetectionResult[] {
    const findings: DetectionResult[] = [];

    for (const [techName, tech] of Object.entries(database)) {
        if (!tech.dom) continue;

        // Normalize to array of rules (or strings)
        // In vuln-db.json, dom can be String[] or Object
        let patterns: any[] = []; // Strings or Objects
        if (Array.isArray(tech.dom)) {
            patterns = tech.dom;
        } else {
            // If object, keys are selectors, values are rules
            patterns = Object.entries(tech.dom).map(([selector, rule]) => ({ selector, ...(rule as object) }));
        }

        // Iterate patterns
        for (const pattern of patterns) {
            try {
                const selector = typeof pattern === 'string' ? pattern : pattern.selector; // If object from Object.entries map
                // Handle the case where pattern IS the rule object but we need selector.
                // Wait, if dom is { "selector": {} }, then the map above handles it.
                // If dom is ["selector"], then pattern is string.

                const nodes = document.querySelectorAll(selector);
                if (nodes.length === 0) continue;

                if (typeof pattern === 'string') {
                    // Existence match
                    findings.push({ name: techName, confidence: 100 });
                    continue;
                }

                // Complex match (attributes, text)
                for (const node of Array.from(nodes)) {
                    let matched = true;
                    let version: string | undefined;

                    // Check Attributes
                    if (pattern.attributes) {
                        for (const [attr, regex] of Object.entries(pattern.attributes)) {
                            const val = node.getAttribute(attr) || '';
                            // If regex is object { regex: "", ... }
                            const pStr = typeof regex === 'string' ? regex : (regex as any).regex;
                            const p = safeRegex(pStr);

                            if (!p || !p.regex.test(val)) {
                                matched = false;
                                break;
                            }
                            if (p.versionTemplate) {
                                version = extractVersion(val, p.regex, p.versionTemplate);
                            }
                        }
                    }

                    // Check Text
                    if (matched && pattern.text) {
                        const val = node.textContent || '';
                        const pStr = typeof pattern.text === 'string' ? pattern.text : (pattern.text as any).regex;
                        const p = safeRegex(pStr);
                        if (!p || !p.regex.test(val)) {
                            matched = false;
                        } else if (p.versionTemplate) {
                            version = extractVersion(val, p.regex, p.versionTemplate);
                        }
                    }

                    if (matched) {
                        findings.push({ name: techName, version, confidence: 100 });
                        break; // Found one matching node for this pattern
                    }
                }

            } catch (e) {
                // Selector error or other issue
            }
        }
    }
    return findings;
}

/**
 * Initial bulk scan of the DOM.
 */
export function scanDOM(database: Record<string, any>, fullHTML: boolean = false): DetectionResult[] {
    const results: DetectionResult[] = [];

    // 1. Meta Tags
    document.querySelectorAll('meta').forEach(meta => {
        results.push(...scanSingleMeta(meta, database));
    });

    // 2. Script Tags
    document.querySelectorAll('script[src]').forEach(script => {
        results.push(...scanSingleScript(script as HTMLScriptElement, database));
    });

    // 3. Generic DOM Selectors
    results.push(...scanSelectors(database));

    // 4. Full HTML (Only if requested)
    if (fullHTML) {
        const pageHTML = document.documentElement.outerHTML;
        for (const [techName, tech] of Object.entries(database)) {
            if (!tech.html) continue;
            const patterns = Array.isArray(tech.html) ? tech.html : [tech.html];
            for (const patternStr of patterns) {
                const parsed = safeRegex(typeof patternStr === 'string' ? patternStr : (patternStr as any).regex);
                if (parsed && parsed.regex.test(pageHTML)) {
                    results.push({ name: techName, confidence: 100 });
                    break;
                }
            }
        }
    }

    return results;
}

/**
 * Starts a MutationObserver to watch for changes and re-scan.
 */
export function startObservation(database: Record<string, any>, callback: (findings: DetectionResult[]) => void) {
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const observer = new MutationObserver(() => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => {
            // Run partial scan (no HTML regex)
            const findings = scanDOM(database, false);
            if (findings.length > 0) {
                callback(findings);
            }
        }, 1000); // 1s debounce
    });

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true // Also watch attributes for selector matching
    });

    return observer;
}

/**
 * Scans client-side cookies.
 */
export function scanCookies(database: Record<string, any>): DetectionResult[] {
    const findings: DetectionResult[] = [];
    const cookieStr = document.cookie || '';
    if (!cookieStr) return [];

    for (const [techName, tech] of Object.entries(database)) {
        if (!tech.cookies) continue;
        for (const [cookieName, pattern] of Object.entries(tech.cookies)) {
            if (cookieStr.includes(cookieName + '=')) {
                const patternStr = typeof pattern === 'string' ? pattern : (pattern as any).regex;
                if (!patternStr) {
                    findings.push({ name: techName, confidence: 100 });
                    continue;
                }
                const parsed = safeRegex(patternStr);
                if (parsed && parsed.regex.test(cookieStr)) {
                    const version = parsed.versionTemplate ? extractVersion(cookieStr, parsed.regex, parsed.versionTemplate) : undefined;
                    findings.push({ name: techName, version, confidence: 100 });
                }
            }
        }
    }
    return findings;
}

/**
 * Scans CSS rules.
 */
export function scanCSS(database: Record<string, any>): DetectionResult[] {
    const findings: DetectionResult[] = [];
    let cssText = '';

    try {
        for (const sheet of Array.from(document.styleSheets)) {
            try {
                // Accessing cssRules might throw SecurityError for CORS
                for (const rule of Array.from(sheet.cssRules)) {
                    cssText += rule.cssText + ' ';
                }
            } catch (e) {
                // Ignore CORS errors
            }
        }
    } catch (e) { }

    if (!cssText) return [];

    for (const [techName, tech] of Object.entries(database)) {
        if (!tech.css) continue;
        const patterns = Array.isArray(tech.css) ? tech.css : [tech.css];
        for (const patternStr of patterns) {
            const parsed = safeRegex(typeof patternStr === 'string' ? patternStr : (patternStr as any).regex);
            if (parsed && parsed.regex.test(cssText)) {
                const version = parsed.versionTemplate ? extractVersion(cssText, parsed.regex, parsed.versionTemplate) : undefined;
                findings.push({ name: techName, version, confidence: 100 });
                break; // Found one matching pattern for this tech
            }
        }
    }

    return findings;
}
