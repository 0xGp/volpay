import React from 'react';
import { SkeletonText } from './SkeletonText';

export const ProfileSkeleton = () => {
    return (
        <div className="max-w-7xl mx-auto p-6 md:p-0 animate-pulse">
            {/* Header Skeleton */}
            <div className="mb-8">
                <SkeletonText width={200} height={32} className="mb-2" />
                <SkeletonText width={400} height={16} />
            </div>

            {/* Tabs Skeleton */}
            <div className="flex gap-4 mb-8 border-b border-slate-100 pb-2">
                <div className="h-8 w-20 bg-slate-100 rounded-lg" />
                <div className="h-8 w-20 bg-slate-100 rounded-lg" />
                <div className="h-8 w-20 bg-slate-100 rounded-lg" />
                <div className="h-8 w-20 bg-slate-100 rounded-lg" />
            </div>

            {/* Grid Layout Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12 mt-5">
                {/* Sidebar Skeleton */}
                <div className="lg:col-span-3 space-y-6">
                    {/* Profile Card Skeleton */}
                    <div className="bg-[#FBFBFB] border-2 border-slate-200 p-6 rounded-xl flex flex-col items-center">
                        <div className="w-20 h-20 rounded-full bg-slate-200 mb-4" />
                        <div className="h-6 w-32 bg-slate-200 rounded mb-4" />
                        <div className="w-full space-y-3">
                            <div className="h-4 w-full bg-slate-100 rounded" />
                            <div className="h-4 w-4/5 bg-slate-100 rounded" />
                            <div className="h-4 w-3/4 bg-slate-100 rounded" />
                        </div>
                    </div>

                    {/* Location Card Skeleton */}
                    <div className="bg-[#FBFBFB] border-2 border-slate-200 p-6 rounded-xl">
                        <div className="h-5 w-24 bg-slate-200 rounded mb-4" />
                        <div className="flex justify-between items-center">
                            <div className="h-4 w-16 bg-slate-100 rounded" />
                            <div className="h-4 w-16 bg-slate-100 rounded" />
                        </div>
                    </div>
                </div>

                {/* Main Content Skeleton */}
                <div className="lg:col-span-9">
                    <div className="bg-[#FBFBFB] border-2 border-slate-200 p-8 rounded-xl h-full">
                        <div className="h-7 w-48 bg-slate-200 rounded mb-8" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i}>
                                    <div className="h-4 w-24 bg-slate-200 rounded mb-2" />
                                    <div className="h-12 w-full bg-slate-100 rounded-lg" />
                                </div>
                            ))}
                            <div className="md:col-span-2">
                                <div className="h-4 w-24 bg-slate-200 rounded mb-2" />
                                <div className="h-32 w-full bg-slate-100 rounded-lg" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* User Settings Skeleton */}
            <div>
                <div className="mb-6">
                    <div className="h-8 w-40 bg-slate-200 rounded mb-2" />
                    <div className="h-4 w-64 bg-slate-100 rounded" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="bg-[#FBFBFB] border border-slate-100 p-3 rounded-md flex items-center justify-between">
                            <div className="h-5 w-24 bg-slate-100 rounded" />
                            <div className="w-8 h-4.5 bg-slate-200 rounded-full" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
