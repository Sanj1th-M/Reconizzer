const fs = require('fs');
const path = require('path');

// INTERNAL MOCK of safeRegex
function safeRegex(pattern) {
    if (!pattern) return null;
    try {
        let cleanPattern = pattern;
        let versionTemplate;

        // 1. Handle Wappalyzer's version flags
        const versionMatch = cleanPattern.match(/\\;version:\\?(\d+)/);
        if (versionMatch) {
            versionTemplate = `\\${versionMatch[1]}`;
            cleanPattern = cleanPattern.replace(/\\;version:\\?(\d+)/, '');
        }

        let flags = 'i';
        if (cleanPattern.includes('(?i)')) {
            cleanPattern = cleanPattern.replace(/\(\?i\)/g, '');
            flags = 'i';
        }

        return {
            regex: new RegExp(cleanPattern, flags),
            versionTemplate
        };
    } catch (err) {
        return null;
    }
}

// INTERNAL MOCK of extractVersion
function extractVersion(content, regex, template) {
    const match = content.match(regex);
    if (!match || !template) return undefined;

    let version = template;
    for (let i = 1; i < match.length; i++) {
        version = version.replace(`\\${i}`, match[i] ?? '');
    }
    return version;
}

// Main Test
const dbPath = path.join(__dirname, 'src/assets/vuln-db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const jquery = db['jQuery'];

console.log('jQuery Entry:', JSON.stringify(jquery, null, 2));

const mockContent = '/jquery-3.6.0.min.js';

if (jquery.scriptSrc) {
    const patterns = Array.isArray(jquery.scriptSrc) ? jquery.scriptSrc : [jquery.scriptSrc];
    patterns.forEach(p => {
        console.log('\n--- Testing Pattern ---');
        console.log('Original:', p);
        const parsed = safeRegex(p);
        console.log('Parsed:', JSON.stringify(parsed, (key, value) => {
            if (value instanceof RegExp) return value.toString();
            return value;
        }, 2));

        const match = mockContent.match(parsed.regex);
        console.log('Matches:', match);

        if (match) {
            console.log('MATCHED against:', mockContent);
            const v = extractVersion(mockContent, parsed.regex, parsed.versionTemplate);
            console.log('Extracted Version:', v);
        } else {
            console.log('Did NOT match:', mockContent);
        }
    });
}
