'use client';

import { Icon } from '@iconify/react';
import { InputHTMLAttributes } from 'react';

interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
    placeholder?: string;
    showShortcut?: boolean;
    shortcutText?: string;
    containerClassName?: string;
}

export const SearchInput = ({
    placeholder = 'Search Anything...',
    showShortcut = true,
    shortcutText = '⌘K',
    containerClassName = '',
    className = '',
    ...props
}: SearchInputProps) => {
    return (
        <div className={`relative group ${containerClassName}`}>
            <Icon icon="iconamoon:search-thin" className=" absolute w-6 h-6 left-3 top-1/2 -translate-y-1/2 text-gray-medium text-lg" />
            <input
                type="text"
                className={`w-full pl-10 pr-4 py-3 bg-white rounded-md text-md   border-gray-medium  border transition-all border-solid ${showShortcut ? 'pr-12' : ''} ${className}`}
                placeholder={placeholder}
                {...props}
            />
            {showShortcut && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#444141] font-medium bg-secondary px-1.5 py-0.5 rounded border border-slate-200">
                    {shortcutText}
                </span>
            )}
        </div>
    );
};