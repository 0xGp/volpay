import React from "react";

export const SkeletonTable = ({ rows = 5 }: { rows?: number }) => {
    return (
        <div className="w-full animate-pulse">
            {/* Header Skeleton */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
                <div className="h-4 w-24 bg-slate-200 rounded" />
                <div className="h-4 w-32 bg-slate-200 rounded" />
                <div className="h-4 w-40 bg-slate-200 rounded" />
                <div className="h-4 w-20 bg-slate-200 rounded" />
                <div className="h-4 w-20 bg-slate-200 rounded" />
            </div>

            {/* Rows Skeleton */}
            <div className="divide-y divide-slate-100">
                {Array.from({ length: rows }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-white">
                        <div className="flex items-center gap-3 w-1/4">
                            <div className="h-10 w-10 rounded-full bg-slate-100 shrink-0" />
                            <div className="space-y-2">
                                <div className="h-4 w-24 bg-slate-100 rounded" />
                                <div className="h-3 w-16 bg-slate-50 rounded" />
                            </div>
                        </div>
                        <div className="h-4 w-32 bg-slate-100 rounded" />
                        <div className="h-6 w-20 bg-slate-100 rounded-full" />
                        <div className="h-4 w-24 bg-slate-100 rounded" />
                        <div className="h-6 w-16 bg-slate-100 rounded-full" />
                    </div>
                ))}
            </div>
        </div>
    );
};