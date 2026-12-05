import React from 'react';
import { clsx } from 'clsx';

export type StatusType = 'Active' | 'Suspended' | 'Pending' | 'Rejected' | 'Completed' | 'Cancelled' | string;

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
    status: StatusType;
    className?: string;
}

export const StatusPill: React.FC<StatusPillProps> = ({ status, className, ...props }) => {
    let pillClasses = "";
    
    // Normalize status for comparisons
    const normalizedStatus = status.toLowerCase();

    if (normalizedStatus === 'active' || normalizedStatus === 'completed') {
        pillClasses = "bg-[#DCFCE7] text-[#15803D]";
    } else if (normalizedStatus === 'suspended') {
        pillClasses = "bg-[#FCE8E6] text-[#C5221F]";
    } else if (normalizedStatus === 'pending' || normalizedStatus === 'cancelled') {
        pillClasses = "bg-[#FEF3C7] text-[#2B2B1A]";
    } else {
        pillClasses = "bg-[#CFD8DC] text-[#263238]";
    }

    return (
        <span
            className={clsx(
                "inline-block text-center whitespace-nowrap w-24 py-1 rounded-md text-sm font-medium transition-all duration-200",
                pillClasses,
                className
            )}
            {...props}
        >
            {status}
        </span>
    );
};
