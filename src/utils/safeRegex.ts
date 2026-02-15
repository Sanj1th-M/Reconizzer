/**
 * Cleans and converts PCRE/Python style regex patterns into a format
 * compatible with JavaScript's RegExp.
 */
export function safeRegex(pattern: string): { regex: RegExp; versionTemplate?: string | undefined } | null {
    if (!pattern) return null;

    try {
        let cleanPattern = pattern;
        let versionTemplate: string | undefined;

        // 1. Handle Wappalyzer's version flags (e.g., \;version:\1)
        const versionMatch = cleanPattern.match(/\\;version:\\?(\d+)/);
        if (versionMatch) {
            versionTemplate = `\\${versionMatch[1]}`;
            cleanPattern = cleanPattern.replace(/\\;version:\\?(\d+)/, '');
        }

        // 2. Handle Case-Insensitive Flag (?i)
        let flags = 'i'; // Default to case-insensitive based on requirements
        if (cleanPattern.includes('(?i)')) {
            cleanPattern = cleanPattern.replace(/\(\?i\)/g, '');
            flags = 'i';
        }

        // 3. Handle specific PCRE assertions if they break JS (basic cases)
        // Most Wappalyzer regexes are simple enough or use basic groups.
        // If we find complex ones, we'll expand this helper.

        return {
            regex: new RegExp(cleanPattern, flags),
            versionTemplate
        };
    } catch (err) {
        console.warn(`[safeRegex] Failed to parse pattern: ${pattern}`, err);
        return null;
    }
}

/**
 * Extracts version from a string using a regex and a template.
 */
export function extractVersion(content: string, regex: RegExp, template: string): string | undefined {
    const match = content.match(regex);
    if (!match || !template) return undefined;

    let version = template;
    for (let i = 1; i < match.length; i++) {
        version = version.replace(`\\${i}`, match[i] ?? '');
    }
    return version;
}
