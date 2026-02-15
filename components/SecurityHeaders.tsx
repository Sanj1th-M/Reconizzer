/**
 * Security Headers Display Component
 */


import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { sanitizeText } from '../lib/utils/sanitizer';
import type { HeaderResult } from '../types/scan';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

interface SecurityHeadersProps {
    headers: HeaderResult[];
}

export function SecurityHeaders({ headers }: SecurityHeadersProps) {
    if (headers.length === 0) {
        return (
            <Card>
                <CardContent className="py-8 text-center text-dark-muted">
                    No header data available
                </CardContent>
            </Card>
        );
    }

    const missing = headers.filter(h => !h.present);
    const present = headers.filter(h => h.present);

    return (
        <div className="space-y-4">
            {/* Missing Headers (Security Issues) */}
            {missing.length > 0 && (
                <div>
                    <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-risk-high" />
                        Missing Headers ({missing.length})
                    </h3>
                    <div className="space-y-2">
                        {missing.map((header, i) => (
                            <Card key={i} className="border-risk-high/30">
                                <CardContent className="p-3">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <code className="text-sm font-mono">
                                                {sanitizeText(header.header)}
                                            </code>
                                            {header.recommendation && (
                                                <p className="text-xs text-dark-muted mt-1">
                                                    {sanitizeText(header.recommendation)}
                                                </p>
                                            )}
                                        </div>
                                        <Badge
                                            variant={
                                                header.severity === 'critical' ? 'critical' :
                                                    header.severity === 'high' ? 'destructive' :
                                                        header.severity === 'medium' ? 'warning' : 'default'
                                            }
                                            className="ml-2"
                                        >
                                            {header.severity.toUpperCase()}
                                        </Badge>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            )}

            {/* Present Headers */}
            {present.length > 0 && (
                <div>
                    <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-risk-low" />
                        Configured Headers ({present.length})
                    </h3>
                    <div className="space-y-2">
                        {present.map((header, i) => (
                            <Card key={i} className="border-risk-low/30">
                                <CardContent className="p-3">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <code className="text-sm font-mono">
                                                {sanitizeText(header.header)}
                                            </code>
                                            {header.value && (
                                                <p className="text-xs text-dark-muted mt-1 font-mono break-all">
                                                    {sanitizeText(header.value)}
                                                </p>
                                            )}
                                        </div>
                                        <Badge variant="success" className="ml-2">
                                            PRESENT
                                        </Badge>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
