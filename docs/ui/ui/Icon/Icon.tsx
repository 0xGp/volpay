import React from "react";

const cx = (...classes: Array<string | undefined | false>) => classes.filter(Boolean).join(" ");

interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
    name: string;
    className?: string;
    size?: "sm" | "md" | "lg" | "xl" | number;
}

export function Icon({ name, className, size = "md", ...props }: IconProps) {
    // Map size prop to pixel sizes or class logic if preferred
    // For Material Icons, usually font-size controls it.
    // sm: 18px, md: 24px, lg: 36px, xl: 48px
    const sizeClasses = {
        sm: "text-[18px]",
        md: "text-[24px]",
        lg: "text-[36px]",
        xl: "text-[48px]",
    };

    const fontSizeClass =
        typeof size === "number"
            ? `text-[${size}px]`
            : sizeClasses[size as keyof typeof sizeClasses] || "text-[24px]";

    return (
        <span
            className={cx("material-icons-outlined", fontSizeClass, className)}
            {...props}
        >
            {name}
        </span>
    );
}
