/**
 * Badge Component (ShadcnUI)
 */

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils/cn';

const badgeVariants = cva(
    'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
    {
        variants: {
            variant: {
                default:
                    'border-transparent bg-dark-surface text-dark-text hover:bg-dark-border',
                critical:
                    'border-transparent bg-risk-critical text-white',
                destructive:
                    'border-transparent bg-risk-high text-white',
                warning:
                    'border-transparent bg-risk-medium text-dark-bg',
                success:
                    'border-transparent bg-risk-low text-white',
                outline: 'text-dark-text border-dark-border',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    }
);

export interface BadgeProps
    extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
    return (
        <div className={cn(badgeVariants({ variant }), className)} {...props} />
    );
}

export { Badge, badgeVariants };
