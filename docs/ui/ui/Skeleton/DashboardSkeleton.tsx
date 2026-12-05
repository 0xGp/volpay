import React from 'react';
import { SkeletonCard } from './SkeletonCard';
import { SkeletonTable } from './SkeletonTable';
import { SkeletonText } from './SkeletonText';

export const DashboardSkeleton = () => {
    return (
        <div className="max-w-7xl h-full mx-auto flex flex-col animate-pulse">
            <div className="shrink-0">
                {/* Header Skeleton */}
                <div className="mb-8">
                    <SkeletonText width={200} height={32} className="mb-2" />
                </div>

                {/* Stats Grid Skeleton */}
                <div className="flex flex-row gap-5 mb-5 justify-between">
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                </div>

                {/* Chart Section Skeleton */}
                <div className="bg-[#FBFBFB] p-6 rounded-xl border border-slate-100 mb-5 h-[400px]">
                    <SkeletonText width={150} height={24} className="mb-6" />
                    <div className="w-full h-[300px] bg-slate-100 rounded" />
                </div>
            </div>

            {/* User Table Section Skeleton */}
            <div className="flex-1 bg-white rounded-xl border border-slate-100 overflow-hidden">
                <SkeletonTable rows={8} />
            </div>
        </div>
    );
};
