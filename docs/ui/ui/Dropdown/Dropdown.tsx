'use client';

import React, { useState, useRef, useEffect } from 'react';
import { clsx, type ClassValue } from 'clsx';

function cn(...inputs: ClassValue[]) {
    return clsx(inputs);
}

interface DropdownProps {
    trigger: React.ReactNode;
    children: React.ReactNode;
    align?: 'left' | 'right';
    className?: string;
    dropdownClassName?: string;
}

export const Dropdown = ({
    trigger,
    children,
    align = 'right',
    className,
    dropdownClassName,
}: DropdownProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div className={cn('relative inline-block text-left', className)} ref={dropdownRef}>
            <div onClick={() => setIsOpen(!isOpen)} className="cursor-pointer">
                {trigger}
            </div>

            {isOpen && (
                <div
                    className={cn(
                        'absolute mt-2 z-50 min-w-[200px] rounded-xl bg-white shadow-lg border border-slate-100 py-2 focus:outline-none transition-all duration-200 transform scale-100 opacity-100 origin-top-right',
                        align === 'right' ? 'right-0' : 'left-0',
                        dropdownClassName
                    )}
                >
                    {children}
                </div>
            )}
        </div>
    );
};

interface DropdownItemProps {
    onClick?: () => void;
    children: React.ReactNode;
    className?: string;
    icon?: React.ReactNode;
}

export const DropdownItem = ({ onClick, children, className, icon }: DropdownItemProps) => {
    return (
        <button
            onClick={onClick}
            className={cn(
                'flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-500 hover:bg-slate-50 hover:text-black transition-colors text-left',
                className
            )}
        >
            {icon && <span className="shrink-0">{icon}</span>}
            <span className="flex-1">{children}</span>
        </button>
    );
};
