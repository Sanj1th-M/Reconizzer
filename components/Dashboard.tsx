/**
 * Main Dashboard Component
 * Tabbed interface for viewing all scan results.
 * Fetches technology detections from chrome.storage.local (set by background.ts).
 */

import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { useScanStore } from '../lib/hooks/useScanStore';
import { useVulnerabilityScanner } from '../lib/hooks/useVulnerabilityScanner';
import { analyzeHeaders } from '../lib/detectors/headerAnalyzer';
import { discoverSubdomains } from '../lib/api/subdomainApi';
import { TechStackList } from './TechStackList';
import { SecurityHeaders } from './SecurityHeaders';
import type { TechDetection } from '../types/scan';

import { Loader2, Cpu, Shield, Network } from 'lucide-react';

type Tab = 'technologies' | 'headers' | 'subdomains';

export function Dashboard() {
    const [activeTab, setActiveTab] = useState<Tab>('technologies');
    const [techDetections, setTechDetections] = useState<TechDetection[]>([]);
    const store = useScanStore();
    const { scanAllTechnologies, loading: vulnLoading } = useVulnerabilityScanner();

    const { isScanning } = store;

    // Start scan on mount
    useEffect(() => {
        console.log('Dashboard mounted, starting scan...');
        startScan();
    }, []);

    const startScan = async () => {
        try {
            store.setScanning(true);

            // Get active tab
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            console.log('Active tab found:', tab);

            if (!tab?.id || !tab?.url) {
                console.error('No active tab found or tab has no URL', tab);
                throw new Error('No active tab found');
            }

            store.setUrl(tab.url);

            // 1. Fetch technology detections from chrome.storage.local
            //    (background.ts stores them there after header + content analysis)
            const storageKey = `tab_${tab.id}`;
            const stored = await chrome.storage.local.get(storageKey);
            const storedData = stored[storageKey];

            let detections: TechDetection[] = [];

            if (storedData?.detections?.length) {
                detections = storedData.detections;
            }

            // 2. Also trigger an on-demand content scan to catch anything new
            try {
                const scanResult = await chrome.tabs.sendMessage(tab.id, { type: 'START_SCAN' });
                if (scanResult?.technologies) {
                    store.setTechnologies(scanResult.technologies);
                }
            } catch (err) {
                console.warn('Content script scan failed (may not be loaded):', err);
            }

            // 3. Re-fetch storage after content script sends its results
            await new Promise((r) => setTimeout(r, 500));
            const refreshed = await chrome.storage.local.get(storageKey);
            const refreshedData = refreshed[storageKey];
            if (refreshedData?.detections?.length) {
                detections = refreshedData.detections;
            }

            setTechDetections(detections);

            // Convert detections to Technology[] for backward compatibility with vuln scanner
            const techList = detections.map((d) => ({
                name: d.name,
                version: d.version,
                category: d.categories[0] ?? 'Other',
                confidence: d.confidence,
                detectionMethod: d.method as any,
            }));
            store.setTechnologies(techList);

            // 4. Get headers from background script
            const headers = await chrome.runtime.sendMessage({
                type: 'GET_HEADERS',
                tabId: tab.id,
                url: tab.url // Pass URL for fallback fetching if cache is empty
            });

            const headerResults = analyzeHeaders(headers || {});
            store.setHeaders(headerResults);

            // 5. Scan for vulnerabilities
            if (techList.length > 0) {
                const vulnerabilities = await scanAllTechnologies(techList);
                store.setVulnerabilities(vulnerabilities);
            }

            // 6. Discover subdomains
            if (tab.url) {
                try {
                    const url = new URL(tab.url);
                    const domain = url.hostname;
                    const subdomains = await discoverSubdomains(domain);
                    store.setSubdomains(subdomains);
                } catch (e) {
                    console.error('Subdomain discovery failed:', e);
                }
            }
        } catch (error) {
            console.error('Scan failed:', error);
            if (error instanceof Error) {
                console.error('Error details:', error.message, error.stack);
            }
        } finally {
            store.setScanning(false);
        }
    };

    const tabs: { id: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
        {
            id: 'technologies',
            label: 'Technologies',
            icon: <Cpu className="w-4 h-4" />,
            count: techDetections.length,
        },
        {
            id: 'headers',
            label: 'Headers',
            icon: <Shield className="w-4 h-4" />,
            count: store.headers.filter((h) => !h.present).length,
        },
        {
            id: 'subdomains',
            label: 'Subdomains',
            icon: <Network className="w-4 h-4" />,
            count: store.subdomains.length,
        },
    ];

    return (
        <div className="w-full h-full bg-dark-bg text-dark-text overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-dark-surface border-b border-dark-border px-3 py-2">
                <div className="flex items-center gap-2">
                    <img src={chrome.runtime.getURL('icon/icon.svg')} alt="Reconizzer" className="w-6 h-6 rounded" />
                    <h1 className="text-sm font-bold">Reconizzer</h1>
                </div>
                <p className="text-xs text-dark-muted truncate">{store.url || 'No URL'}</p>
            </div>

            {/* Removed Risk Score Chart to save space */}

            {/* Tabs */}
            <div className="flex border-b border-dark-border px-2 bg-dark-surface overflow-x-auto no-scrollbar">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id
                            ? 'border-blue-500 text-blue-500'
                            : 'border-transparent text-dark-muted hover:text-dark-text'
                            }`}
                    >
                        {tab.icon}
                        <span>{tab.label}</span>
                        {tab.count !== undefined && tab.count > 0 && (
                            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-dark-border">
                                {tab.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-2">
                {activeTab === 'technologies' && (
                    <TechStackList
                        detections={techDetections}
                        technologies={store.technologies}
                        vulnerabilities={store.vulnerabilities}
                    />
                )}

                {activeTab === 'headers' && (
                    <SecurityHeaders headers={store.headers} />
                )}

                {activeTab === 'subdomains' && (
                    <div className="space-y-2">
                        {store.subdomains.length === 0 ? (
                            <Card>
                                <CardContent className="py-8 text-center text-dark-muted">
                                    No subdomains discovered
                                </CardContent>
                            </Card>
                        ) : (
                            store.subdomains.map((subdomain, i) => (
                                <Card key={i}>
                                    <CardContent className="p-3">
                                        <code className="text-sm">{subdomain}</code>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="border-t border-dark-border p-2 bg-dark-surface">
                <Button
                    onClick={startScan}
                    disabled={isScanning || vulnLoading}
                    variant="primary"
                    className="w-full"
                >
                    {isScanning || vulnLoading ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Scanning...
                        </>
                    ) : (
                        'Rescan'
                    )}
                </Button>
            </div>
        </div>
    );
}
