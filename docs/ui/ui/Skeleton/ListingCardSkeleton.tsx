import React from 'react';

export const ListingCardSkeleton = () => {
    return (
        <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden animate-pulse h-[380px]">
            <div className="relative h-[180px] bg-slate-200" />
            <div className="p-6">
                <div className="h-6 w-3/4 bg-slate-200 rounded mb-4" />
                <div className="flex items-center gap-4 mb-5">
                    <div className="h-4 w-12 bg-slate-100 rounded" />
                    <div className="h-4 w-12 bg-slate-100 rounded" />
                    <div className="h-4 w-12 bg-slate-100 rounded" />
                </div>
                <div className="space-y-2 mb-6">
                    <div className="h-3 w-full bg-slate-50 rounded" />
                    <div className="h-3 w-5/6 bg-slate-50 rounded" />
                </div>
                <div className="flex items-center justify-between">
                    <div className="h-8 w-1/2 bg-slate-100 rounded-full" />
                    <div className="w-10 h-10 bg-slate-100 rounded-full" />
                </div>
            </div>
        </div>
    );
};
