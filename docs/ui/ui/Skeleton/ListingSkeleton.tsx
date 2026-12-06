import React from 'react';
import { ListingCardSkeleton } from './ListingCardSkeleton';
import { SkeletonText } from './SkeletonText';

export const ListingSkeleton = () => {
    return (
        <div className="max-w-7xl mx-auto md:px-6 lg:px-8 animate-pulse">
            {/* Page Header Skeleton */}
            <div className="mb-8">
                <SkeletonText width={150} height={32} className="mb-2" />
                <SkeletonText width={250} height={16} />
            </div>

            {/* Stats & Search Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="md:col-span-3 h-10 bg-slate-100 rounded-lg" />
                <div className="h-10 bg-slate-100 rounded-xl" />
            </div>

            {/* Tabs Skeleton */}
            <div className="flex gap-4 mb-6 p-3">
                <div className="h-8 w-16 bg-slate-100 rounded-lg" />
                <div className="h-8 w-16 bg-slate-100 rounded-lg" />
                <div className="h-8 w-16 bg-slate-100 rounded-lg" />
            </div>

            {/* Grid Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
                {Array.from({ length: 6 }).map((_, i) => (
                    <ListingCardSkeleton key={i} />
                ))}
            </div>
        </div>
    );
};
