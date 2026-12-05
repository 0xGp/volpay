import React from 'react';
import { SkeletonText } from './SkeletonText';

export const DocumentReviewSkeleton = () => {
    return (
        <div className="relative w-full max-w-[1120px] max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-8 shadow-2xl">
            <div className="mb-8 pr-12">
                <SkeletonText width={280} height={28} className="mb-3" />
                <SkeletonText width="70%" height={16} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[390px_1fr]">
                <div className="flex flex-col gap-5">
                    <div className="rounded-2xl border border-[#F3F3F3] p-4">
                        <div className="flex items-center gap-4">
                            <SkeletonText circle width={64} height={64} />
                            <div className="flex min-w-0 flex-1 flex-col gap-2">
                                <SkeletonText width={140} height={14} />
                                <SkeletonText width="90%" height={12} />
                                <SkeletonText width={120} height={12} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#F3F3F3] p-5">
                        <SkeletonText width={160} height={16} className="mb-4" />
                        <div className="space-y-4">
                            <SkeletonText width="100%" height={14} />
                            <SkeletonText width="85%" height={14} />
                            <SkeletonText width="70%" height={14} />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E9E9E9] bg-[#FBFBFB] p-5">
                        <SkeletonText width={80} height={16} className="mb-4" />
                        <SkeletonText width="100%" height={120} className="rounded-xl" />
                        <SkeletonText width="100%" height={44} className="mt-4 rounded-xl" />
                    </div>
                </div>

                <div className="rounded-2xl border border-[#F3F3F3] p-5">
                    <div className="mb-5 flex items-center justify-between">
                        <SkeletonText width={160} height={16} />
                        <SkeletonText width={100} height={32} />
                    </div>
                    <SkeletonText width="100%" height={260} className="rounded-xl" />
                    <div className="mt-6 space-y-4 border-t border-[#F1F1F3] pt-5">
                        <SkeletonText width={140} height={16} />
                        <SkeletonText width="60%" height={14} />
                        <div className="flex gap-4">
                            <SkeletonText width={120} height={40} className="rounded-lg" />
                            <SkeletonText width={120} height={40} className="rounded-lg" />
                        </div>
                        <SkeletonText width="100%" height={110} className="rounded-2xl" />
                        <div className="flex justify-end gap-4">
                            <SkeletonText width={120} height={44} className="rounded-lg" />
                            <SkeletonText width={200} height={44} className="rounded-lg" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
