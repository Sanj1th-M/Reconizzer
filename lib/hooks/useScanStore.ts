/**
 * Zustand State Store for Scan Results
 */

import { create } from 'zustand';
import type { Technology, HeaderResult, Vulnerability } from '../../types/scan';

interface ScanStoreState {
    url: string;
    technologies: Technology[];
    headers: HeaderResult[];
    vulnerabilities: Vulnerability[];
    subdomains: string[];
    riskScore: number;
    isScanning: boolean;

    setUrl: (url: string) => void;
    setTechnologies: (technologies: Technology[]) => void;
    setHeaders: (headers: HeaderResult[]) => void;
    setVulnerabilities: (vulnerabilities: Vulnerability[]) => void;
    setSubdomains: (subdomains: string[]) => void;
    setRiskScore: (score: number) => void;
    setScanning: (scanning: boolean) => void;
    reset: () => void;
}

const initialState = {
    url: '',
    technologies: [] as Technology[],
    headers: [] as HeaderResult[],
    vulnerabilities: [] as Vulnerability[],
    subdomains: [] as string[],
    riskScore: 0,
    isScanning: false,
};

export const useScanStore = create<ScanStoreState>((set) => ({
    ...initialState,

    setUrl: (url: string) => set({ url }),
    setTechnologies: (technologies: Technology[]) => set({ technologies }),
    setHeaders: (headers: HeaderResult[]) => set({ headers }),
    setVulnerabilities: (vulnerabilities: Vulnerability[]) => set({ vulnerabilities }),
    setSubdomains: (subdomains: string[]) => set({ subdomains }),
    setRiskScore: (riskScore: number) => set({ riskScore }),
    setScanning: (isScanning: boolean) => set({ isScanning }),
    reset: () => set(initialState),
}));
