import React from "react";

const cx = (...classes: Array<string | undefined | false>) => classes.filter(Boolean).join(" ");

export interface Tab {
    name: string;
    label: string;
}

export interface TabsProps {
    tabs: Tab[];
    activeTab: string;
    onTabChange: (tabName: string) => void;
    className?: string;
}

export const Tabs = ({ tabs, activeTab, onTabChange, className }: TabsProps) => {
    return (
        <div className={cx("bg-gray-active p-1.5 max-w-full rounded-md mb-12", className)}>
            <div className="max-w-4xl flex flex-wrap gap-2 items-center">
                {tabs.map((tab) => (
                    <button
                        key={tab.name}
                        onClick={() => onTabChange(tab.name)}
                        className={cx(
                            "flex-1.5 py-2 px-5 rounded-md font-medium transition-all",
                            activeTab === tab.name
                                ? "bg-white text-slate-900"
                                : "text-[#646466]"
                        )}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
        </div>
    );
};
