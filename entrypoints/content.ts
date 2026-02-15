/**
 * Reconizzer Pro — Content Scanner
 * Coordinates DOM scanning and communicates with injected main-world script.
 */

import { technologies } from '../lib/technologies';
import { scanDOM, scanCookies, scanCSS, startObservation, type DetectionResult } from '../src/utils/domScanner';

(function reconProContent() {
    // Idempotency: prevent double injection
    if ((window as any).__reconizzer_loaded) return;
    (window as any).__reconizzer_loaded = true;

    let database: Record<string, any> | null = null;
    let reportedTech = new Set<string>();

    // 1. Inject Main World Script
    const injectScript = () => {
        try {
            const script = document.createElement('script');
            script.src = chrome.runtime.getURL('inject.js');
            script.onload = () => script.remove();
            (document.head || document.documentElement).appendChild(script);
        } catch (err) {
            console.error('Reconizzer Pro: Failed to inject spy', err);
        }
    };

    // 2. Fetch Database from Background
    const fetchDatabase = async () => {
        return new Promise<Record<string, any>>((resolve) => {
            chrome.runtime.sendMessage({ type: 'GET_DATABASE' }, (response) => {
                resolve(response || {});
            });
        });
    };

    // 3. Existing Scanners (Hybrid Confidence)
    function scanDOMWeighted() {
        const domResults: Record<string, number> = {};
        for (const [techName, tech] of Object.entries(technologies)) {
            if (!tech.dom) continue;
            for (const [selector, pattern] of Object.entries(tech.dom)) {
                try {
                    if (document.querySelector(selector)) {
                        domResults[techName] = (domResults[techName] || 0) + (pattern as any).confidence;
                    }
                } catch (e) { }
            }
        }
        return domResults;
    }

    // 4. Reporting Logic (Debounced)
    let reportTimeout: ReturnType<typeof setTimeout> | null = null;
    let pendingDetections: DetectionResult[] = [];

    const reportFindings = (results: DetectionResult[], jsMatches: any[] = [], deepResults: any = {}) => {
        // Filter out highly redundant reports
        const newDetections = results.filter(r => !reportedTech.has(r.name));
        if (newDetections.length === 0 && jsMatches.length === 0) return;

        newDetections.forEach(r => reportedTech.add(r.name));
        pendingDetections.push(...newDetections);

        if (reportTimeout) clearTimeout(reportTimeout);
        reportTimeout = setTimeout(() => {
            chrome.runtime.sendMessage({
                type: 'RECONIZZER_PRO_REPORT',
                data: {
                    js: jsMatches,
                    deep: deepResults,
                    dom: scanDOMWeighted(),
                    html: {},
                    surface: pendingDetections,
                    url: window.location.href,
                    timestamp: Date.now()
                }
            }).catch(() => { });
            pendingDetections = [];
            reportTimeout = null;
        }, 500);
    };

    // 5. Message Listener (Window) - From Main World Spy
    window.addEventListener('message', async (event) => {
        if (event.source !== window || event.data?.type !== 'RECONIZZER_PRO_JS_SCAN') return;

        if (!database) {
            database = await fetchDatabase();
        }

        const { matches, deepResults } = event.data.payload;
        const initialResults = scanDOM(database);
        reportFindings(initialResults, matches, deepResults);
    });

    // 6. Start Observers
    const initScanner = async () => {
        if (!database) {
            database = await fetchDatabase();
        }

        // --- PHASE 1: JS Probing ---
        // Extract all JS probes from DB
        const jsProbes: Record<string, string[]> = {};
        for (const [techName, tech] of Object.entries(database)) {
            if (tech.js) {
                jsProbes[techName] = Object.keys(tech.js);
            }
        }

        // Send to injected script
        window.postMessage({
            type: 'RECONIZZER_PRO_SET_PROBES',
            payload: jsProbes
        }, '*');

        // --- PHASE 2: Initial DOM Scan ---
        // Run full scan including HTML regexes on load
        const domResults = scanDOM(database, true);
        const cookieResults = scanCookies(database);
        const cssResults = scanCSS(database);

        // Protocol Check
        const protocolResults: DetectionResult[] = [];
        try {
            const nav = (performance.getEntriesByType('navigation')[0] as any);
            if (nav && nav.nextHopProtocol) {
                if (nav.nextHopProtocol === 'h2') protocolResults.push({ name: 'HTTP/2', confidence: 100 });
                if (nav.nextHopProtocol === 'h3') protocolResults.push({ name: 'HTTP/3', confidence: 100 });
            }
        } catch (e) { }

        reportFindings([...domResults, ...cookieResults, ...cssResults, ...protocolResults]);

        // --- PHASE 3: Dynamic Observation ---
        // Observer runs partial scan (selectors only) on mutation
        startObservation(database, (newFindings) => {
            reportFindings(newFindings);
        });
    };

    // 7. Manual trigger from UI
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (message.type === 'START_SCAN') {
            initScanner().then(() => {
                sendResponse({ success: true });
            });
            return true;
        } else if (message.type === 'FETCH_HEAD') {
            // Trigger a HEAD request so background webRequest can capture headers
            fetch(window.location.href, { method: 'HEAD' }).catch(() => { });
            sendResponse({ initiated: true });
            return true;
        }
        return false;
    });

    // Start everything
    injectScript();
    initScanner();

    console.log('Reconizzer Pro: Content script initialized with SPA support');
})();
