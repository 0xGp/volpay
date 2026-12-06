import React from "react";

const cx = (...classes: Array<string | undefined | false>) => classes.filter(Boolean).join(" ");

export interface SwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    description?: string;
    checkedClassName?: string;
}

export const Switch = ({ checked, onChange, description, checkedClassName = 'bg-primary' }: SwitchProps) => {
    return (
        <div className="flex flex-col gap-3">
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={cx(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                    checked ? checkedClassName : "bg-slate-200"
                )}
            >
                <span
                    aria-hidden="true"
                    className={cx(
                        "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                        checked ? "translate-x-5" : "translate-x-0"
                    )}
                />
            </button>
            {description && (
                <p className="text-gray-light text-md mt-1">
                    {description}
                </p>
            )}
        </div>
    );
};
