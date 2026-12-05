import React from "react";

export const SkeletonCard = () => {
    return (
        <div className="bg-[#FBFBFB] p-6 rounded-xl border border-slate-100 w-full flex justify-between items-start animate-pulse">
            <div className="flex-1">
                <div className="h-4 w-24 bg-slate-200 rounded mb-4" />
                <div className="h-8 w-16 bg-slate-200 rounded" />
            </div>
            <div className="border-[#E5E7EB] border p-1 rounded-md">
                <div className="w-6 h-6 bg-slate-200 rounded" />
            </div>
        </div>
    );
};