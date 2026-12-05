import React from "react";
import { Icon } from "@iconify/react";

const cx = (...classes: Array<string | undefined | false>) => classes.filter(Boolean).join(" ");

export type BadgeVariant = "neutral" | "success" | "warning" | "info";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    children: React.ReactNode;
    variant?: BadgeVariant;
    icon?: string;
    className?: string;
}

export function Badge({
    children,
    variant = "neutral",
    icon,
    className,
    ...props
}: BadgeProps) {
    const variants = {
        neutral: "bg-[#F3F3F3] rounded-md text-[#63626A] px-3 text-sm py-1 font-medium",
        success: "bg-[#E1F8F0] text-[#81A196] border border-[#E1F8F0] rounded-md  px-3 text-sm py-1 font-medium",
        warning: "bg-[#FFF7E5]  text-[#A4997D] border border-[#FFF7E1] rounded-md  px-3 text-sm py-1 font-medium",
        info: "bg-[#E5F1FF] text-[#4E567D] border border-[#E1F8F0] rounded-md  px-3 text-sm py-1 font-medium",
    };

    return (
        <span
            className={cx(
                "inline-flex items-center gap-1.5 px-1 py-1 rounded-full text-md font-medium",
                variants[variant],
                className
            )}
            {...props}
        >
            {icon && <Icon icon={icon} width={18} height={18} className="text-inherit" />}
            {children}
        </span>
    );
}
