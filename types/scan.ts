/**
 * Shared Type Definitions for Reconizzer
 */

export interface Technology {
    name: string;
    version?: string | undefined;
    category: string;
    categoryId?: number;
    categories?: string[];
    confidence: number;
    detectionMethod: 'dom' | 'header' | 'script' | 'meta' | 'global' | 'cookie' | 'implied' | 'js';
    icon?: string;
    website?: string;
}

/** Detection result as stored by background.ts */
export interface TechDetection {
    name: string;
    version?: string;
    method: string;
    categories: string[];
    categoryIds: number[];
    icon: string;
    website: string;
    confidence: number;
    metadata?: any;
}

export interface HeaderResult {
    header: string;
    present: boolean;
    value?: string | undefined;
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    recommendation: string;
}

export interface Vulnerability {
    id: string;
    summary: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    cvss?: number | undefined;
    affectedPackage: string;
    affectedVersions: string[];
    fixedVersions?: string[] | undefined;
    references: string[];
    publishedAt?: string | undefined;
}

export interface ScanState {
    url: string;
    timestamp: number;
    technologies: Technology[];
    headers: HeaderResult[];
    vulnerabilities: Vulnerability[];
    subdomains: string[];
    riskScore: number;
    isScanning: boolean;
}
