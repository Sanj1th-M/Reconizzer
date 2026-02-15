/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class', // Enable dark mode via class strategy
    content: [
        './entrypoints/**/*.{ts,tsx,html}',
        './components/**/*.{ts,tsx}',
        './lib/**/*.{ts,tsx}'
    ],
    theme: {
        extend: {
            colors: {
                // Dark mode color palette
                dark: {
                    bg: '#0a0a0a',
                    surface: '#1a1a1a',
                    border: '#2a2a2a',
                    text: '#e5e5e5',
                    muted: '#737373'
                },
                // Risk severity colors
                risk: {
                    low: '#22c55e',
                    medium: '#f59e0b',
                    high: '#ef4444',
                    critical: '#dc2626'
                }
            },
            borderRadius: {
                lg: '0.5rem',
                md: '0.375rem',
                sm: '0.25rem'
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite'
            }
        }
    },
    plugins: []
};
