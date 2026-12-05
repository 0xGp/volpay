import React, { InputHTMLAttributes, forwardRef, useState } from 'react';
import clsx from 'clsx';
import { Icon } from '@iconify/react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    fullWidth?: boolean;
    showPasswordToggle?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    (
        {
            label,
            error,
            helperText,
            className,
            fullWidth = true,
            type = 'text',
            showPasswordToggle = false,
            required,
            ...props
        },
        ref
    ) => {
        const [showPassword, setShowPassword] = useState(false);
        const inputType = showPasswordToggle && showPassword ? 'text' : type;

        const baseInputStyles = 'px-md py-sm border rounded-standard text-sm md:text-base md:py-base font-primary text-gray-light transition-base placeholder:text-gray-light disabled:bg-black-5 disabled:text-black-40 disabled:cursor-not-allowed';

        const stateStyles = error
            ? 'border-error focus:border-error focus:ring-4 focus:ring-red-100'
            : 'border-black-20 ';

        const widthStyles = fullWidth ? 'w-full' : '';

        return (
            <div className={clsx('flex flex-col gap-sm', fullWidth && 'w-full')}>
                {label && (
                    <label className="text-sm font-semibold md:text-base text-black">
                        {label}
                        {required && <span className="text-error ml-1">*</span>}
                    </label>
                )}

                <div className="relative">
                    <input
                        ref={ref}
                        type={inputType}
                        className={clsx(
                            baseInputStyles,
                            stateStyles,
                            widthStyles,
                            showPasswordToggle && 'pr-10',
                            'focus:outline-none',
                            className
                        )}
                        required={required}
                        {...props}
                    />

                    {showPasswordToggle && type === 'password' && (
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-black-40 hover:text-black-80 transition-base"
                            tabIndex={-1}
                        >
                            <Icon
                                icon={showPassword ? "hugeicons:view-off" : "hugeicons:view"}
                                width="20"
                                height="20"
                            />
                        </button>
                    )}
                </div>

                {error && (
                    <span className="text-xs text-error">{error}</span>
                )}

                {helperText && !error && (
                    <span className="text-xs text-black-40">{helperText}</span>
                )}
            </div>
        );
    }
);

Input.displayName = 'Input';
