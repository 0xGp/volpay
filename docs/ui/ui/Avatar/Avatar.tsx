'use client';

import Image from 'next/image';
import React, { useState, useEffect } from 'react';

export interface AvatarProps {
    src?: string;
    alt?: string;
    name?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

export const Avatar = ({
    src,
    alt = 'User avatar',
    name = 'User',
    size = 'md',
    className = ''
}: AvatarProps) => {
    const [imageError, setImageError] = useState(false);

    // Trim src to handle whitespace-only strings
    const trimmedSrc = src?.trim();

    // Reset error state when src changes
    useEffect(() => {
        setImageError(false);
    }, [trimmedSrc]);

    // Get initials from name (first letter of first two words)
    const getInitials = (name: string): string => {
        const words = name.trim().split(' ');
        if (words.length >= 2) {
            return `${words[0][0]}${words[1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    // Size mapping
    const sizeClasses = {
        sm: 'w-6 h-6 text-xs',
        md: 'w-8 h-8 text-sm',
        lg: 'w-10 h-10 text-base',
        xl: 'w-12 h-12 text-lg'
    };

    const sizePixels = {
        sm: 24,
        md: 32,
        lg: 40,
        xl: 48
    };

    // Generate a consistent color based on the name
    const getBackgroundColor = (name: string): string => {
        const colors = [
            'bg-blue-500',
            'bg-green-500',
            'bg-purple-500',
            'bg-pink-500',
            'bg-indigo-500',
            'bg-teal-500',
            'bg-orange-500',
            'bg-cyan-500'
        ];

        const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
        return colors[index];
    };

    // Determine whether to show initials
    const shouldShowInitials = !trimmedSrc || imageError;

    return (
        <div className={`${sizeClasses[size]} shrink-0 aspect-square rounded-full overflow-hidden flex items-center justify-center ${className}`}>
            {shouldShowInitials ? (
                <div className={`w-full h-full ${getBackgroundColor(name)} flex items-center justify-center text-white font-semibold rounded-full`}>
                    {getInitials(name)}
                </div>
            ) : (
                <Image
                    src={trimmedSrc!}
                    alt={alt}
                    width={sizePixels[size]}
                    height={sizePixels[size]}
                    className="h-full w-full rounded-full object-cover"
                    onError={() => setImageError(true)}
                />
            )}
        </div>
    );
};
