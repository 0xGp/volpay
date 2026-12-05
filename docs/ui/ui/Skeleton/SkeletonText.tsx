import React from "react";

interface SkeletonProps {
    className?: string;
    width?: string | number;
    height?: string | number;
    circle?: boolean;
}

export const SkeletonText: React.FC<SkeletonProps> = ({
    className = "",
    width,
    height,
    circle
}) => {
    const style: React.CSSProperties = {
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
    };

    return (
        <div
            className={`bg-slate-200 animate-pulse ${circle ? 'rounded-full' : 'rounded'} ${className}`}
            style={style}
        />
    );
};