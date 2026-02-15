/**
 * Reconizzer Pro — Technology Database
 * High-accuracy schema with weighted confidence scores.
 */

export interface Pattern {
    regex?: string;
    exists?: boolean;
    confidence: number;
    version?: string; // Regex with capture group for version
}

export interface TechEntryPro {
    cats: number[];
    icon: string;
    website: string;
    html?: Pattern | Pattern[];
    headers?: Record<string, string | Pattern>;
    js?: Record<string, Pattern>;
    dom?: Record<string, Pattern>;
    scriptSrc?: string | string[] | Pattern | Pattern[];
    meta?: Record<string, string | Pattern>;
    implies?: string[];
}

export const technologies: Record<string, TechEntryPro> = {
    Shopify: {
        cats: [1, 6],
        icon: 'shopify.svg',
        website: 'https://shopify.com',
        js: {
            Shopify: { exists: true, confidence: 100 },
            'Shopify.theme.name': { regex: '.*', confidence: 100 },
        },
        dom: {
            "link[href*='cdn.shopify.com']": { exists: true, confidence: 50 },
            "form[action*='/cart/add']": { exists: true, confidence: 50 },
            "script[src*='shopify']": { exists: true, confidence: 30 },
        },
        html: { regex: 'cdn\\.shopify\\.com', confidence: 50 },
        meta: { generator: { regex: 'Shopify', confidence: 100 } },
        implies: [],
    },

    WordPress: {
        cats: [1, 11],
        icon: 'wordpress.svg',
        website: 'https://wordpress.org',
        headers: { 'X-Powered-By': { regex: 'WordPress', confidence: 100 } },
        html: [
            { regex: 'wp-content|wp-includes', confidence: 60 },
            { regex: '(<link[^>]+s[0-9]+\\.wp\\.com|wp-json)', confidence: 40 },
        ],
        js: {
            wp_username: { exists: true, confidence: 100 },
            wp_common: { exists: true, confidence: 50 },
        },
        dom: {
            '#wpadminbar': { exists: true, confidence: 100 },
            '.wp-block-group': { exists: true, confidence: 40 },
        },
        meta: { generator: { regex: 'WordPress\\s+([\\d.]+)', version: '\\1', confidence: 100 } },
        implies: ['PHP', 'MySQL'],
    },

    'Next.js': {
        cats: [12, 18, 22, 57],
        icon: 'nextjs.svg',
        website: 'https://nextjs.org',
        js: {
            __NEXT_DATA__: { exists: true, confidence: 100 },
            'next.version': { regex: '([\\d.]+)', version: '\\1', confidence: 100 },
        },
        dom: {
            'div#__next': { exists: true, confidence: 80 },
            'script[src*="/_next/static/"]': { exists: true, confidence: 60 },
        },
        html: { regex: '/_next/static', confidence: 50 },
        meta: { generator: { regex: 'Next\\.js\\s*([\\d.]+)?', version: '\\1', confidence: 100 } },
        implies: ['React', 'Node.js'],
    },

    React: {
        cats: [12],
        icon: 'react.svg',
        website: 'https://reactjs.org',
        js: {
            React: { exists: true, confidence: 100 },
            'React.version': { regex: '([\\d.]+)', version: '\\1', confidence: 100 },
            __REACT_DEVTOOLS_GLOBAL_HOOK__: { exists: true, confidence: 50 },
        },
        dom: {
            '[data-reactroot]': { exists: true, confidence: 100 },
            '[data-reactid]': { exists: true, confidence: 100 },
        },
        implies: [],
    },

    jQuery: {
        cats: [59],
        icon: 'jquery.svg',
        website: 'https://jquery.com',
        js: {
            jQuery: { exists: true, confidence: 100 },
            'jQuery.fn.jquery': { regex: '([\\d.]+)', version: '\\1', confidence: 100 },
        },
        scriptSrc: { regex: 'jquery[.-]([\\d.]+)(?:\\.min)?\\.js', version: '\\1', confidence: 100 },
        implies: [],
    },

    'Tailwind CSS': {
        cats: [66],
        icon: 'tailwindcss.svg',
        website: 'https://tailwindcss.com',
        html: [
            { regex: 'class="[^"]*(?:sm:|md:|lg:|xl:|2xl:)', confidence: 70 },
            { regex: 'class="[^"]*(?:flex|grid|items-center|justify-between)', confidence: 40 },
        ],
        implies: [],
    },

    'Google Analytics': {
        cats: [10],
        icon: 'google-analytics.svg',
        website: 'https://analytics.google.com',
        js: {
            ga: { exists: true, confidence: 100 },
            gtag: { exists: true, confidence: 100 },
            GoogleAnalyticsObject: { exists: true, confidence: 50 },
        },
        scriptSrc: { regex: 'googletagmanager\\.com/gtag', confidence: 100 },
        implies: [],
    },

    Sentry: {
        cats: [13],
        icon: 'sentry.svg',
        website: 'https://sentry.io',
        js: {
            Sentry: { exists: true, confidence: 100 },
            'Sentry.SDK_VERSION': { regex: '([\\d.]+)', version: '\\1', confidence: 100 },
        },
        dom: {
            'script[src*="browser.sentry-cdn.com"]': { exists: true, confidence: 100 },
        },
        implies: [],
    },

    PHP: {
        cats: [27],
        icon: 'php.svg',
        website: 'https://php.net',
        headers: { 'X-Powered-By': { regex: 'PHP/?([\\d.]+)?', version: '\\1', confidence: 100 } },
        implies: [],
    },

    'Node.js': {
        cats: [27],
        icon: 'nodejs.svg',
        website: 'https://nodejs.org',
        headers: { 'X-Powered-By': { regex: 'Express|Node\\.js', confidence: 100 } },
        implies: [],
    },

    Vercel: {
        cats: [62],
        icon: 'vercel.svg',
        website: 'https://vercel.com',
        headers: {
            'x-vercel-id': { exists: true, confidence: 100 },
            'server': { regex: 'Vercel', confidence: 100 }
        },
        implies: [],
    },
};

export const categories: Record<number, string> = {
    "1": "CMS",
    "2": "Message boards",
    "3": "Database managers",
    "4": "Documentation",
    "5": "Widgets",
    "6": "Ecommerce",
    "7": "Photo galleries",
    "8": "Wikis",
    "9": "Hosting panels",
    "10": "Analytics",
    "11": "Blogs",
    "12": "JavaScript frameworks",
    "13": "Issue trackers",
    "14": "Video players",
    "15": "Comment systems",
    "16": "Security",
    "17": "Font scripts",
    "18": "Web frameworks",
    "19": "Miscellaneous",
    "20": "Editors",
    "21": "LMS",
    "22": "Web servers",
    "23": "Cache tools",
    "24": "Rich text editors",
    "25": "Graphics",
    "26": "Mobile frameworks",
    "27": "Programming languages",
    "28": "Operating systems",
    "29": "Search engines",
    "30": "Web mail",
    "31": "CDN",
    "32": "Marketing automation",
    "33": "Web server extensions",
    "34": "Databases",
    "35": "Maps",
    "36": "Advertising",
    "37": "Network devices",
    "38": "Media servers",
    "39": "Webcams",
    "40": "Printers",
    "41": "Payment processors",
    "42": "Tag managers",
    "43": "Paywalls",
    "44": "Build systems",
    "45": "Network storage",
    "46": "Remote access",
    "47": "Development",
    "48": "Network management",
    "49": "IaaS",
    "50": "PaaS",
    "51": "SaaS",
    "52": "Live chat",
    "53": "CRM",
    "54": "SEO",
    "55": "Email",
    "56": "CI",
    "57": "Static site generators",
    "58": "User onboarding",
    "59": "JavaScript libraries",
    "60": "Containers",
    "61": "SaaS",
    "62": "PaaS",
    "63": "IaaS",
    "64": "Reverse proxies",
    "65": "Load balancers",
    "66": "UI frameworks",
    "67": "Cookie compliance",
    "68": "Accessibility",
    "69": "Social networks",
    "70": "SSL/TLS certificate authorities",
    "71": "Affiliate programs",
    "72": "Appointment scheduling",
    "73": "Testing",
    "74": "A/B Testing",
    "75": "Translation",
    "76": "Feature management",
    "77": "Localization",
    "78": "Customer data platform",
    "79": "Web design",
    "80": "WordPress themes",
    "81": "WordPress plugins",
    "82": "Shopify apps",
    "83": "Magento extensions",
    "84": "Drupal modules",
    "85": "Joomla extensions",
    "86": "Browser fingerprinting",
    "87": "WordPress plugins",
    "88": "Hosting",
    "89": "Digital asset management",
    "90": "Recruitment",
    "91": "Buy now pay later",
    "92": "RUM",
    "94": "Promotions",
    "95": "Reviews",
    "96": "Search as a service",
    "97": "Customer data platform",
    "98": "Vulnerability management",
    "99": "Architecture",
    "100": "WordPress plugins",
    "101": "WordPress plugins",
    "102": "WordPress plugins",
    "103": "Livestreaming",
    "105": "Augmented reality",
    "106": "Vulnerability management",
    "107": "Generative AI",
    "108": "Low-code / No-code",
    "109": "Financing & donations",
    "111": "Fundraising"
};

export function getCategoryNames(tech: TechEntryPro): string[] {
    return tech.cats.map((catId) => categories[catId] ?? 'Other');
}
