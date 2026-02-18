# Reconizzer

A production-grade Firefox browser extension for web technology reconnaissance and security analysis. Identifies CMS, frameworks, servers, and libraries using a multi-layered detection engine.

## Add this Extention on Firefox/Firefox-Android

https://addons.mozilla.org/addon/reconizzer-pro/

## Features

- 🔍 **Technology Detection**: Identifies 35+ web technologies using Reconizzer-schema regex patterns.
- ⚡ **Multi-Layered Analysis**: Scans HTTP headers, HTML source, `<meta>` tags, and main-world JS globals.
- 🔗 **Implies Resolution**: Automatically detects implied technologies (e.g., WordPress → PHP + MySQL).
- 🛡️ **Security Header Analysis**: Analyzes response headers for missing or misconfigured protections.
- 🐛 **CVE Detection**: Queries OSV.dev for known vulnerabilities in detected libraries.
- 🌐 **Subdomain Discovery**: Uses Certificate Transparency logs via crt.sh.
- 🎨 **Modern UI**: Clean, category-grouped dark-mode interface.

## Tech Stack

- **Framework**: Custom esbuild-based build system
- **Language**: TypeScript
- **UI**: React + Tailwind CSS
- **State Management**: Zustand
- **Security**: DOMPurify for sanitization

## Installation

### Development

```bash
# Install dependencies
npm install

# Build for development
npm run build
```

### Loading in Firefox

1. Run `npm run build`
2. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on"
4. Navigate to the `dist/` folder and select `manifest.json`

## Project Structure

```
WA-reconizzer/
├── components/           # React UI components
│   ├── ui/              # Base UI components
│   ├── Dashboard.tsx    # Main dashboard
│   ├── TechStackList.tsx # Grouped technology list
│   └── SecurityHeaders.tsx
├── entrypoints/         # Extension entry points
│   ├── background.ts    # Service worker (Engine)
│   ├── content.ts       # Content script (Scanner)
│   ├── inject.ts        # Main-world JS probe
│   └── popup/           # Popup UI entry
├── lib/
│   ├── technologies.ts  # Wappalyzer-schema database
│   ├── detectors/       # Security analyzers
│   ├── api/             # External API integrations
│   └── hooks/           # React hooks
├── types/               # TypeScript definitions
├── public/              # Static assets and manifest.json
└── build.ts             # Custom build script (esbuild)
```

## Security Features

- ✅ Manifest V3 compliant
- ✅ Strict CSP (no `unsafe-eval` or `unsafe-inline`)
- ✅ Minimal permissions (`activeTab`, `storage`, `webRequest`, `scripting`, `tabs`)
- ✅ DOMPurify sanitization for all rendered content
- ✅ Passive analysis only (no active scanning)

## Usage

1. Click the extension icon in Firefox toolbar.
2. The extension automatically scans the current webpage and response headers.
3. View results in the popup:
   - **Technologies**: Grouped by category with version info and CVE badges.
   - **Headers**: HTTP security header analysis.
   - **Subdomains**: Discovered subdomains for the hostname.

## License

MIT

## Disclaimer

This tool is for educational and defensive security purposes only. Always obtain proper authorization before analyzing systems you don't own.
