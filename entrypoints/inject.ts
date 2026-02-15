/**
 * Reconizzer Pro — Main-World Spy
 * Deep probing of window variables and metadata extraction.
 */

(function reconProSpy() {
    function resolvePath(path: string): any {
        let obj: any = window;
        const keys = path.split('.');
        for (const key of keys) {
            if (obj == null) return undefined;
            obj = obj[key];
        }
        return obj;
    }

    interface JsMatch {
        tech: string;
        path: string;
        value: any;
        exists: boolean;
    }

    // Listen for probes from content script
    window.addEventListener('message', (event) => {
        if (event.source !== window || event.data?.type !== 'RECONIZZER_PRO_SET_PROBES') return;

        const probes = event.data.payload as Record<string, string[]>; // tech -> [paths]
        const matches: JsMatch[] = [];

        // Dynamic Probing
        for (const [tech, paths] of Object.entries(probes)) {
            for (const path of paths) {
                const value = resolvePath(path);
                if (value !== undefined) {
                    matches.push({
                        tech,
                        path,
                        value: typeof value === 'function' ? '[Function]' : value,
                        exists: true,
                    });
                }
            }
        }

        // Special deep probes for metadata (Keep these as they are complex logic, not just existence)
        const deepResults: Record<string, any> = {};

        // Shopify metadata
        const shopify = (window as any).Shopify;
        if (shopify) {
            deepResults['Shopify'] = {
                theme: shopify.theme?.name,
                shop: shopify.shop,
                currency: shopify.currency?.active,
            };
        }

        // Next.js metadata
        const nextData = (window as any)['__NEXT_DATA__'];
        if (nextData) {
            deepResults['Next.js'] = {
                // Try to find version in common locations
                version: (window as any).next?.version || nextData.runtimeConfig?.nextVersion,
                buildId: nextData.buildId,
                page: nextData.page,
            };
        }

        // --- ENRICHMENT: Manual Version Probes ---
        // React (Fiber & Global)
        if ((window as any).React?.version) {
            deepResults['React'] = { version: (window as any).React.version };
        } else {
            // Try to find React Fiber
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, null);
            let node;
            while ((node = walker.nextNode())) {
                // Modern React (17+) Fiber Check
                // Look for properties starting with __reactFiber or __reactInternalInstance
                const keys = Object.keys(node);
                const fiberKey = keys.find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
                if (fiberKey) {
                    // React 17+ usually
                    deepResults['React'] = { version: '17+' };
                    const fiber = (node as any)[fiberKey];
                    // Try to refine
                    if (fiber.return === null && fiber.tag === 3) {
                        // HostRoot
                        if (fiber.stateNode?.current?.memoizedState?.element?.type?.prototype?.isReactComponent) {
                            // It's a root
                        }
                    }
                }

                // Legacy React Root Container (v15/16)
                if ((node as any)._reactRootContainer) {
                    // Try to dig for version if exposed (rare)
                    // Check for Next.js version in __NEXT_DATA__ (runtimeConfig)
                    if ((window as any).__NEXT_DATA__?.runtimeConfig?.reactVersion) {
                        deepResults['React'] = { version: (window as any).__NEXT_DATA__.runtimeConfig.reactVersion };
                    }
                }
            }
        }

        // MobX
        if ((window as any).__mobxGlobal?.version) deepResults['MobX'] = { version: (window as any).__mobxGlobal.version };

        // Angular
        const angular = (window as any).angular;
        if (angular?.version?.full) deepResults['Angular'] = { version: angular.version.full };

        // jQuery
        const jq = (window as any).jQuery || (window as any).$;
        if (jq?.fn?.jquery) deepResults['jQuery'] = { version: jq.fn.jquery };

        // Vue
        const vue = (window as any).Vue;
        if (vue?.version) deepResults['Vue'] = { version: vue.version };

        // Send results back
        window.postMessage({
            type: 'RECONIZZER_PRO_JS_SCAN',
            payload: {
                matches,
                deepResults
            }
        }, '*');

        console.log('Reconizzer Pro: Dynamic JS probing complete', { count: matches.length });
    });

    console.log('Reconizzer Pro: Spy initialized, waiting for probes...');
})();
