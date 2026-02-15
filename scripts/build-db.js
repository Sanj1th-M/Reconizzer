import fs from 'fs/promises';
import path from 'path';
import { execSync } from 'child_process';

const BASE_REPO_URL = 'https://raw.githubusercontent.com/enthec/webappanalyzer/main/src/technologies';
const RETIRE_JS_URL = 'https://raw.githubusercontent.com/RetireJS/retire.js/master/repository/jsrepository.json';
const OSV_API = 'https://api.osv.dev/v1/query';

const TARGET_CMS = ['WordPress', 'Drupal', 'Joomla', 'Magento', 'Shopify', 'Nginx', 'Apache'];
const OUTPUT_DIR = path.join(process.cwd(), 'src', 'assets');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'vuln-db.json');

// Helper to fetch using curl.exe to avoid Node networking bugs on Windows
function fetchWithCurl(url, method = 'GET', body = null) {
    try {
        let command = '';
        if (method === 'GET') {
            command = `curl.exe -s -L "${url}"`;
        } else {
            const escapedBody = JSON.stringify(body).replace(/"/g, '\\"');
            command = `curl.exe -s -X POST -H "Content-Type: application/json" -d "${escapedBody}" "${url}"`;
        }
        const result = execSync(command, { encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 });
        if (!result || result.trim() === '404: Not Found') return null;
        return JSON.parse(result);
    } catch (e) {
        return null;
    }
}

async function main() {
    console.log('🚀 Starting Vulnerability Database Compilation...');

    const techMap = {};
    const letters = 'abcdefghijklmnopqrstuvwxyz_'.split('');

    // Step 1: Fetch and Aggregate Enthec
    console.log('Fetching Enthec technologies (aggregating a-z)...');
    for (const char of letters) {
        const url = `${BASE_REPO_URL}/${char}.json`;
        process.stdout.write(`  Processing ${char}.json... `);
        const data = fetchWithCurl(url);
        if (data) {
            let count = 0;
            for (const [name, tech] of Object.entries(data)) {
                const { description, website, saas, ...cleanedTech } = tech;
                techMap[name] = { ...cleanedTech, cves: [] };
                count++;
            }
            console.log(`Done (${count} items)`);
        } else {
            console.log('Skipped (Not found)');
        }
    }

    // Step 2: Fetch Retire.js
    console.log('Fetching Retire.js vulnerabilities...');
    const retireData = fetchWithCurl(RETIRE_JS_URL);
    if (retireData) {
        let matchCount = 0;
        for (const [retireName, component] of Object.entries(retireData)) {
            const enthecMatch = Object.keys(techMap).find(t => t.toLowerCase() === retireName.toLowerCase());
            if (enthecMatch && component.vulnerabilities) {
                matchCount++;
                const cves = component.vulnerabilities.map(v => ({
                    id: v.identifiers?.CVE?.[0] || v.identifiers?.summary || 'Unknown',
                    severity: v.severity || 'medium',
                    affected_versions: v.atOrAbove ? `>=${v.atOrAbove} <${v.below}` : `<${v.below}`
                }));
                techMap[enthecMatch].cves.push(...cves);
            }
        }
        console.log(`Matched ${matchCount} components from Retire.js`);
    }

    // Step 3: Fetch OSV for High Value Targets
    console.log('Fetching OSV vulnerabilities for targets...');
    for (const target of TARGET_CMS) {
        process.stdout.write(`  Querying OSV for ${target}... `);
        // OSV query: we'll try a generic package search
        const data = fetchWithCurl(OSV_API, 'POST', { package: { name: target.toLowerCase() } });
        if (data && data.vulns) {
            const highVulns = data.vulns
                .filter(v => {
                    const spec = v.database_specific || {};
                    const severity = (spec.severity || spec.cvss_score || '').toString().toLowerCase();
                    return severity.includes('high') || severity.includes('critical') || parseFloat(severity) >= 7;
                })
                .map(v => ({
                    id: v.id,
                    severity: v.database_specific?.severity?.toLowerCase() || 'high',
                    affected_versions: v.affected?.[0]?.ranges?.[0]?.events?.[0]?.introduced || 'any'
                }));

            const enthecTarget = Object.keys(techMap).find(t => t.toLowerCase() === target.toLowerCase());
            if (enthecTarget) {
                techMap[enthecTarget].cves.push(...highVulns);
                console.log(`Found ${highVulns.length} high/critical vulnerabilities`);
            } else {
                // Even if not in Enthec, we could add it, but prompt says "merge into techMap"
                console.log(`Found ${highVulns.length} vulns (not in techMap)`);
            }
        } else {
            console.log('No vulns found');
        }
    }

    // Step 4: Output & Logging
    console.log('\nWriting final database...');
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
    await fs.writeFile(OUTPUT_FILE, JSON.stringify(techMap, null, 2));

    const totalVulnerabilities = Object.values(techMap).reduce((acc, tech) => acc + tech.cves.length, 0);
    console.log(`\n✅ Built database with ${Object.keys(techMap).length} technologies and ${totalVulnerabilities} total vulnerabilities.`);
    console.log(`Saved to: ${OUTPUT_FILE}`);
}

main().catch(err => {
    console.error('❌ Build failed:', err);
    process.exit(1);
});
