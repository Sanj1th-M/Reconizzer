/**
 * Reconizzer Pro — Background Confidence Engine
 * Aggregates all detection methods and calculates the final confidence score.
 */

import { technologies, categories } from '../lib/technologies';
import { safeRegex, extractVersion } from '../src/utils/safeRegex';

interface ReportData {
    js: any[];
    deep: Record<string, any>;
    dom: Record<string, number>;
    html: Record<string, { confidence: number; version?: string | undefined }>;
    surface?: any[] | undefined;
    url: string;
}

const finalResults = new Map<number, any[]>();
let database: Record<string, any> = {};

// Cache for headers: tabId -> Record<string, string>
const headerCache = new Map<number, Record<string, string>>();

// 1. Initialize Database (Promise-based to prevent race conditions)
let dbResolve: (value: Record<string, any>) => void;
const dbPromise = new Promise<Record<string, any>>((resolve) => {
    dbResolve = resolve;
});

async function initDatabase() {
    try {
        const url = chrome.runtime.getURL('assets/vuln-db.json');
        const response = await fetch(url);
        database = await response.json();
        dbResolve(database);
        console.log('Reconizzer Pro: Database loaded', Object.keys(database).length, 'technologies');
    } catch (err) {
        console.error('Reconizzer Pro: Failed to load database', err);
        dbResolve({}); // Resolve empty to unblock
    }
}

initDatabase();

// 2. Inject Content Script on Install (No Reload)
chrome.runtime.onInstalled.addListener(async () => {
    console.log('Reconizzer Pro: Extension installed/updated, injecting content scripts...');
    const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    for (const tab of tabs) {
        if (tab.id) {
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: ['content.js']
                });
            } catch (err) {
                // Ignore errors (e.g. restricted tabs)
            }
        }
    }
});

// 2. Header Scanner (with Immediate Storage)
chrome.webRequest.onHeadersReceived.addListener(
    (details) => {
        (async () => {
            // Capture main frame or explicit HEAD requests (fallback)
            if (details.type !== 'main_frame' && (details.type !== 'xmlhttprequest' || details.method !== 'HEAD')) return;

            const tabId = details.tabId;
            const currentHeaders = details.responseHeaders || [];

            // Store headers for the popup to retrieve later
            const headerMap: Record<string, string> = {};
            currentHeaders.forEach(h => {
                if (h.name && h.value) {
                    headerMap[h.name] = h.value;
                }
            });
            headerCache.set(tabId, headerMap);

            if (!database) return;

            const detected = new Map<string, any>();

            for (const [techName, tech] of Object.entries(database)) {
                // Check Headers
                if (tech.headers) {
                    for (const [headerName, pattern] of Object.entries(tech.headers)) {
                        const header = currentHeaders.find(h => h.name.toLowerCase() === headerName.toLowerCase());
                        if (header && header.value) {
                            const patternStr = typeof pattern === 'string' ? pattern : (pattern as any).regex;
                            const parsed = safeRegex(patternStr);
                            if (parsed && parsed.regex.test(header.value)) {
                                const version = parsed.versionTemplate ? extractVersion(header.value, parsed.regex, parsed.versionTemplate) : undefined;
                                detected.set(techName, { confidence: 100, version });
                            }
                        }
                    }
                }

                // Check Cookies
                if (tech.cookies) {
                    const cookieHeaders = currentHeaders.filter(h => h.name.toLowerCase() === 'set-cookie');
                    for (const [cookieName, pattern] of Object.entries(tech.cookies)) {
                        for (const header of cookieHeaders) {
                            if (header.value && header.value.includes(`${cookieName}=`)) {
                                const patternStr = typeof pattern === 'string' ? pattern : (pattern as any).regex;
                                if (!patternStr) {
                                    detected.set(techName, { confidence: 100 });
                                    continue;
                                }
                                const parsed = safeRegex(patternStr);
                                if (parsed && parsed.regex.test(header.value)) {
                                    detected.set(techName, { confidence: 100 });
                                }
                            }
                        }
                    }
                }
            }

            if (detected.size > 0) {
                // Save to storage immediately
                const key = `tab_${tabId}`;
                const stored = await chrome.storage.local.get(key);
                const existing = stored[key]?.detections || [];

                const newDetections = Array.from(detected.entries()).map(([name, data]) => ({
                    name,
                    version: data.version,
                    categories: database[name]?.cats ? database[name].cats.map((c: number) => categories[c] || 'Other') : ['Other'],
                    icon: database[name]?.icon,
                    confidence: 100,
                    method: 'header'
                }));

                // Merge avoiding duplicates
                const merged = [...existing];
                newDetections.forEach(d => {
                    if (!merged.find(m => m.name === d.name)) {
                        merged.push(d);
                    }
                });

                finalResults.set(tabId, merged);
                await updateStoreAndBadge(tabId, merged);
            }
        })();
    },
    { urls: ['<all_urls>'] },
    ['responseHeaders']
);

// Clean up headers when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
    headerCache.delete(tabId);
    finalResults.delete(tabId);
    // Optional: Clean up storage if desired, but keeping it might be useful for history
    // chrome.storage.local.remove(`tab_${tabId}`);
});

// 3. Message Listener
chrome.runtime.onMessage.addListener((message, sender, _sendResponse) => {
    if (message.type === 'RECONIZZER_PRO_REPORT') {
        const tabId = sender.tab?.id;
        if (tabId) {
            processReport(message.data, tabId).then(detections => {
                finalResults.set(tabId, detections);
                updateStoreAndBadge(tabId, detections);
            });
        }
    } else if (message.type === 'GET_DATABASE') {
        (async () => {
            const db = await dbPromise;
            _sendResponse(db);
        })();
        return true; // async
    } else if (message.type === 'GET_HEADERS') {
        const targetTabId = message.tabId;
        const targetUrl = message.url;

        (async () => {
            // 1. Try Cache
            let headers = headerCache.get(targetTabId);

            // 2. Fallback: URL unavailable or no cache
            if (!headers && targetTabId) {
                try {
                    // Trigger fetch from Content Script (bypasses CORS restrictions on background fetch)
                    // The webRequest listener above will capture the headers from this request
                    await chrome.tabs.sendMessage(targetTabId, { type: 'FETCH_HEAD' });

                    // Wait for the request to complete (HEAD is fast)
                    await new Promise(resolve => setTimeout(resolve, 500));

                    // Re-check cache
                    headers = headerCache.get(targetTabId);
                } catch (err) {
                    // Fallback to direct fetch (limited headers due to CORS)
                    if (targetUrl && targetUrl.startsWith('http')) {
                        try {
                            const response = await fetch(targetUrl, { method: 'HEAD', cache: 'no-store' });
                            const fetchedHeaders: Record<string, string> = {};
                            response.headers.forEach((val, key) => {
                                fetchedHeaders[key] = val;
                            });
                            headers = fetchedHeaders;
                            headerCache.set(targetTabId, headers);
                        } catch (e) {
                            console.error('Failed to fetch fallback headers:', e);
                        }
                    }
                }
            }

            _sendResponse(headers || {});
        })();
        return true; // Keep channel open for async response
    }
    return true;
});

async function processReport(report: ReportData, tabId: number) {
    const scores = new Map<string, { total: number; version?: string | undefined; metadata?: any }>();

    // Helper to add detection result
    const addResult = (tech: string, confidence: number, version?: string | undefined) => {
        const entry = scores.get(tech) || { total: 0 };
        entry.total += confidence;
        if (version) entry.version = version;
        scores.set(tech, entry);
    };

    // 1. Process JS Results
    report.js.forEach(match => {
        const tech = technologies[match.tech] || database[match.tech];
        if (tech && tech.js) {
            const probeMatch = tech.js[match.path];
            if (probeMatch) {
                const confidence = typeof probeMatch === 'number' ? probeMatch : (probeMatch.confidence || 100);
                const entry = scores.get(match.tech) || { total: 0 };
                entry.total += confidence;

                // Version extraction from JS value
                const patternStr = (probeMatch as any).regex || (typeof probeMatch === 'string' ? probeMatch : '');
                if (patternStr && match.value) {
                    const parsed = safeRegex(patternStr);
                    if (parsed && match.value) {
                        const m = String(match.value).match(parsed.regex);
                        if (m && parsed.versionTemplate) {
                            entry.version = extractVersion(String(match.value), parsed.regex, parsed.versionTemplate);
                        }
                    }
                }
                scores.set(match.tech, entry);
            }
        }
    });

    // 1b. Process Deep Results (Manual Version Overrides from Inject)
    if (report.deep) {
        Object.entries(report.deep).forEach(([techName, data]: [string, any]) => {
            if (data && data.version) {
                const entry = scores.get(techName) || { total: 0 };
                entry.total += 100; // Boost confidence
                entry.version = data.version; // Override version
                entry.metadata = { ...entry.metadata, ...data };
                scores.set(techName, entry);
            }
        });
    }

    // 2. Process DOM Results

    // 2. Process DOM Results
    Object.entries(report.dom).forEach(([tech, confidence]) => {
        addResult(tech, confidence);
    });

    // 3. Process HTML/Meta Results
    Object.entries(report.html).forEach(([tech, data]) => {
        addResult(tech, data.confidence, data.version);
    });

    // 4. Process Surface Detections (Live Scanner)
    if (report.surface) {
        report.surface.forEach(res => {
            addResult(res.name, res.confidence, res.version);
        });
    }

    // 5. Final Threshold & Implications
    const confirmed = new Array<any>();
    const seen = new Set<string>();

    const checkConfirmed = (techName: string, data: any) => {
        if (seen.has(techName)) return;
        if (data.total >= 50) {
            seen.add(techName);
            const tech = technologies[techName] || database[techName];
            confirmed.push({
                name: techName,
                version: data.version ?? undefined,
                categories: tech?.cats ? tech.cats.map((c: number) => categories[c] || 'Other') : ['Other'],
                icon: tech?.icon,
                confidence: Math.min(data.total, 100),
                metadata: data.metadata,
                method: 'surface_hybrid'
            });

            // Implication Loop
            if (tech?.implies) {
                const implies = Array.isArray(tech.implies) ? tech.implies : [tech.implies];
                implies.forEach((implied: string) => {
                    checkConfirmed(implied, { total: 100, method: 'implied' });
                });
            }
        }
    };

    scores.forEach((data, tech) => checkConfirmed(tech, data));

    // Merge with existing detections (to preserve headers found earlier)
    const key = `tab_${tabId}`;
    const stored = await chrome.storage.local.get(key);
    const existing = stored[key]?.detections || [];

    const mergedResults = [...existing];
    confirmed.forEach(c => {
        const found = mergedResults.find(m => m.name === c.name);
        if (!found) {
            mergedResults.push(c);
        } else {
            // Update confidence or version if needed
            found.confidence = Math.max(found.confidence, c.confidence);
            if (c.version) found.version = c.version;
        }
    });

    return mergedResults;
}

async function updateStoreAndBadge(tabId: number, detections: any[]) {
    const key = `tab_${tabId}`;
    await chrome.storage.local.set({
        [key]: {
            detections,
            timestamp: Date.now()
        }
    });

    const count = detections.length;
    chrome.action.setBadgeText({
        text: count > 0 ? String(count) : '',
        tabId
    });
    chrome.action.setBadgeBackgroundColor({
        color: '#6366f1',
        tabId
    });
}
