import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, rmSync, existsSync } from 'fs';
import { execSync } from 'child_process';

async function buildExtension() {
    console.log('🧹 Cleaning dist folder...');
    if (existsSync('dist')) {
        rmSync('dist', { recursive: true });
    }
    mkdirSync('dist', { recursive: true });

    console.log('📦 Building background script...');
    await esbuild.build({
        entryPoints: ['entrypoints/background.ts'],
        bundle: true,
        outfile: 'dist/background.js',
        format: 'iife',
        target: 'es2020',
        minify: true,
    });

    console.log('📦 Building content script...');
    await esbuild.build({
        entryPoints: ['entrypoints/content.ts'],
        bundle: true,
        outfile: 'dist/content.js',
        format: 'iife',
        target: 'es2020',
        minify: true,
    });

    console.log('📦 Building inject script...');
    await esbuild.build({
        entryPoints: ['entrypoints/inject.ts'],
        bundle: true,
        outfile: 'dist/inject.js',
        format: 'iife',
        target: 'es2020',
        minify: true,
    });

    console.log('📦 Building popup (React app)...');
    await esbuild.build({
        entryPoints: ['entrypoints/popup/main.tsx'],
        bundle: true,
        outfile: 'dist/popup.js',
        format: 'esm',
        target: 'es2020',
        minify: true,
        loader: {
            '.tsx': 'tsx',
            '.ts': 'ts',
        },
        jsx: 'automatic',
    });

    // Build CSS with Tailwind CLI
    console.log('🎨 Building Tailwind CSS...');
    try {
        execSync(
            'npx tailwindcss -i entrypoints/popup/style.css -o dist/style.css --minify',
            { stdio: 'inherit' }
        );
    } catch (err) {
        console.error('Tailwind build failed:', err);
    }

    console.log('📋 Copying static files...');
    copyFileSync('public/manifest.json', 'dist/manifest.json');
    copyFileSync('entrypoints/popup/index.html', 'dist/index.html');

    console.log('📋 Copying icon folder...');
    mkdirSync('dist/icon', { recursive: true });
    // Manually copy each icon
    ['16.png', '32.png', '48.png', '128.png', 'icon.svg'].forEach(file => {
        const src = `public/icon/${file}`;
        const dest = `dist/icon/${file}`;
        if (existsSync(src)) {
            copyFileSync(src, dest);
        }
    });

    console.log('📋 Copying database...');
    mkdirSync('dist/assets', { recursive: true });
    if (existsSync('src/assets/vuln-db.json')) {
        copyFileSync('src/assets/vuln-db.json', 'dist/assets/vuln-db.json');
    }

    console.log('✅ Build complete! Extension is ready in dist/ folder');
}

buildExtension().catch((err) => {
    console.error('❌ Build failed:', err);
    process.exit(1);
});
