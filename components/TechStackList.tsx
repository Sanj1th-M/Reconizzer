/**
 * Technology Stack List Component
 * Displays detected technologies grouped by Wappalyzer category.
 * Shows technology name, version, detection method, and vulnerability badges.
 */

import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { sanitizeText } from '../lib/utils/sanitizer';
import type { Technology, Vulnerability, TechDetection } from '../types/scan';

interface TechStackListProps {
    detections: TechDetection[];
    technologies: Technology[];
    vulnerabilities: Vulnerability[];
}

/** Map category names to color classes */
const CATEGORY_COLORS: Record<string, string> = {
    CMS: 'text-green-400',
    'JavaScript Frameworks': 'text-blue-400',
    'JavaScript Libraries': 'text-purple-400',
    'Web Servers': 'text-orange-400',
    'Web Frameworks': 'text-cyan-400',
    'Programming Languages': 'text-pink-400',
    Analytics: 'text-yellow-400',
    CDN: 'text-teal-400',
    Databases: 'text-red-400',
    Ecommerce: 'text-emerald-400',
    Blogs: 'text-lime-400',
    'Tag Managers': 'text-amber-400',
    'Build Tools': 'text-indigo-400',
    'Static Site Generators': 'text-violet-400',
    'UI Frameworks': 'text-sky-400',
    'Font Scripts': 'text-fuchsia-400',
    'Issue Trackers': 'text-orange-500',
    Miscellaneous: 'text-gray-300',
    RUM: 'text-rose-400',
    Other: 'text-gray-400',
};

/** Map detection method to a user-friendly label */
function methodLabel(method: string): string {
    switch (method) {
        case 'header':
            return '⚡ header';
        case 'html':
            return '🔍 html';
        case 'meta':
            return '📋 meta';
        case 'script':
            return '📜 script';
        case 'js':
            return '🧩 js global';
        case 'cookie':
            return '🍪 cookie';
        case 'implied':
            return '🔗 implied';
        case 'hybrid_pro':
            return '🚀 pro engine';
        default:
            return method;
    }
}

export function TechStackList({ detections, technologies, vulnerabilities }: TechStackListProps) {
    // Prefer TechDetection[] from storage if available, otherwise fall back to Technology[]
    const hasDetections = detections && detections.length > 0;

    if (!hasDetections && technologies.length === 0) {
        return (
            <Card>
                <CardContent className="py-8 text-center text-dark-muted">
                    No technologies detected
                </CardContent>
            </Card>
        );
    }

    const getVulnsForTech = (techName: string): Vulnerability[] => {
        return vulnerabilities.filter(
            (v) => v.affectedPackage.toLowerCase() === techName.toLowerCase()
        );
    };

    const getSeverityVariant = (severity: Vulnerability['severity']) => {
        switch (severity) {
            case 'CRITICAL':
                return 'critical' as const;
            case 'HIGH':
                return 'destructive' as const;
            case 'MEDIUM':
                return 'warning' as const;
            case 'LOW':
                return 'default' as const;
        }
    };

    // Group detections by category
    if (hasDetections) {
        const grouped = new Map<string, TechDetection[]>();
        for (const det of detections) {
            const categoryName = det.categories?.[0] ?? 'Other';
            const existing = grouped.get(categoryName) ?? [];
            existing.push(det);
            grouped.set(categoryName, existing);
        }

        // Sort categories so that ones with more detections come first
        const sortedCategories = Array.from(grouped.entries()).sort(
            (a, b) => b[1].length - a[1].length
        );

        return (
            <div className="space-y-3">
                {sortedCategories.map(([category, techs]) => (
                    <div key={category}>
                        {/* Category header */}
                        <div className="flex items-center gap-2 mb-1.5 px-1">
                            <span
                                className={`text-xs font-semibold uppercase tracking-wider ${CATEGORY_COLORS[category] ?? 'text-gray-400'
                                    }`}
                            >
                                {category}
                            </span>
                            <span className="text-xs text-dark-muted">
                                ({techs.length})
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            {techs.map((det, i) => {
                                const techVulns = getVulnsForTech(det.name);
                                return (
                                    <Card key={i}>
                                        <CardContent className="p-3">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2">
                                                        {/* Tech icon placeholder */}
                                                        <div className="w-5 h-5 rounded bg-dark-border flex items-center justify-center text-[10px] font-bold text-dark-muted flex-shrink-0">
                                                            {det.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <span className="text-sm font-medium">
                                                            {sanitizeText(det.name)}
                                                        </span>
                                                        {det.version && (
                                                            <span className="text-xs text-emerald-400 font-mono bg-emerald-400/10 px-1.5 py-0.5 rounded">
                                                                v{sanitizeText(det.version)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[10px] text-dark-muted">
                                                            {methodLabel(det.method)}
                                                        </span>
                                                        <span className="text-[10px] text-blue-400 font-semibold bg-blue-400/10 px-1 rounded">
                                                            {det.confidence}% match
                                                        </span>
                                                    </div>
                                                    {det.metadata && (
                                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                            {Object.entries(det.metadata).map(([key, value]) => (
                                                                <span key={key} className="text-[9px] bg-dark-border px-1.5 py-0.5 rounded text-dark-muted">
                                                                    <span className="opacity-60">{key}:</span> {String(value)}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Vulnerability badges */}
                                                <div className="flex gap-1 flex-wrap justify-end">
                                                    {techVulns.length > 0 ? (
                                                        <Badge
                                                            variant={getSeverityVariant(techVulns[0]!.severity)}
                                                        >
                                                            {techVulns.length} CVE{techVulns.length > 1 ? 's' : ''}
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="success">SAFE</Badge>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Vulnerability details */}
                                            {techVulns.length > 0 && (
                                                <div className="mt-2 space-y-1 border-t border-dark-border pt-2">
                                                    {techVulns.slice(0, 3).map((vuln, vi) => (
                                                        <div key={vi} className="text-xs text-dark-muted">
                                                            <span className="font-mono">{sanitizeText(vuln.id)}</span>
                                                            {' — '}
                                                            <span>{sanitizeText(vuln.summary).slice(0, 80)}</span>
                                                        </div>
                                                    ))}
                                                    {techVulns.length > 3 && (
                                                        <p className="text-xs text-dark-muted italic">
                                                            +{techVulns.length - 3} more vulnerabilities
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    // Fallback: legacy Technology[] display (ungrouped)
    return (
        <div className="space-y-2">
            {technologies.map((tech, i) => {
                const techVulns = getVulnsForTech(tech.name);
                return (
                    <Card key={i}>
                        <CardContent className="p-3">
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium">
                                            {sanitizeText(tech.name)}
                                        </span>
                                        {tech.version && (
                                            <span className="text-xs text-dark-muted font-mono">
                                                v{sanitizeText(tech.version)}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-xs text-dark-muted">
                                            {tech.category}
                                        </span>
                                        <span className="text-xs text-dark-muted">
                                            {tech.confidence}% confidence
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-1 flex-wrap justify-end">
                                    {techVulns.length > 0 ? (
                                        <Badge variant={getSeverityVariant(techVulns[0]!.severity)}>
                                            {techVulns.length} CVE{techVulns.length > 1 ? 's' : ''}
                                        </Badge>
                                    ) : (
                                        <Badge variant="success">SAFE</Badge>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
