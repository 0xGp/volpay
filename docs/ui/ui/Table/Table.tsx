import React from "react";

const cx = (...classes: Array<string | undefined | false>) => classes.filter(Boolean).join(" ");

export interface Column<T> {
    header: string;
    accessorKey?: keyof T;
    render?: (item: T) => React.ReactNode;
    className?: string;
    headerClassName?: string;
}

interface TableProps<T> {
    columns: Column<T>[];
    data: T[];
    keyExtractor: (item: T) => string | number;
    onRowClick?: (item: T) => void;
    selectable?: boolean;
    selectedIds?: (string | number)[];
    onSelectionChange?: (selectedIds: (string | number)[]) => void;
    isLoading?: boolean;
    containerClassName?: string;
    rowClassName?: string;
    borderVariant?: 'all' | 'rows-only';
    footer?: React.ReactNode;
}

export function Table<T>({
    columns,
    data,
    keyExtractor,
    onRowClick,
    selectable,
    selectedIds = [],
    onSelectionChange,
    isLoading,
    containerClassName,
    rowClassName,
    borderVariant = 'all',
    footer,
}: TableProps<T>) {
    const allSelected = data.length > 0 && selectedIds.length === data.length;

    const handleSelectAll = () => {
        if (onSelectionChange) {
            if (allSelected) {
                onSelectionChange([]);
            } else {
                onSelectionChange(data.map(keyExtractor));
            }
        }
    };

    const handleSelectRow = (id: string | number) => {
        if (onSelectionChange) {
            if (selectedIds.includes(id)) {
                onSelectionChange(selectedIds.filter((selectedId) => selectedId !== id));
            } else {
                onSelectionChange([...selectedIds, id]);
            }
        }
    };

    if (isLoading) {
        return (
            <div className="p-8 text-center text-slate-500">
                Loading...
            </div>
        );
    }

    const isAll = borderVariant === 'all';

    return (
        <div className={cx("overflow-x-auto custom-scrollbar", containerClassName)}>
            <table className={cx("w-full text-left border-collapse relative", isAll && "border border-secondary")}>
                <thead>
                    <tr className="bg-[#FAFAFA] border-b border-secondary">
                        {selectable && (
                            <th className={cx("p-4 w-10 sticky top-0 z-10 bg-[#FAFAFA]", isAll ? "border border-secondary" : "border-b border-secondary")}>
                                <input
                                    type="checkbox"
                                    className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 bg-transparent cursor-pointer"
                                    checked={allSelected}
                                    onChange={handleSelectAll}
                                />
                            </th>
                        )}
                        {columns.map((col, index) => (
                            <th
                                key={index}
                                className={cx(
                                    "p-2 text-sm font-medium text-[#63626A] tracking-wider sticky top-0 z-10 bg-[#FAFAFA]",
                                    isAll ? "border border-secondary" : "border-b border-secondary",
                                    col.headerClassName
                                )}
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-secondary">
                    {data.map((item) => {
                        const id = keyExtractor(item);
                        const isSelected = selectedIds.includes(id);

                        return (
                            <tr
                                key={id}
                                className={cx(
                                    "hover:bg-slate-50 transition-colors",
                                    rowClassName,
                                    onRowClick && "cursor-pointer"
                                )}
                                onClick={() => onRowClick?.(item)}
                            >
                                {selectable && (
                                    <td className={cx("p-4", isAll ? "border border-secondary" : "border-b border-secondary")} onClick={(e) => e.stopPropagation()}>
                                        <input
                                            type="checkbox"
                                            className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 bg-primary cursor-pointer"
                                            checked={isSelected}
                                            onChange={() => handleSelectRow(id)}
                                        />
                                    </td>
                                )}
                                {columns.map((col, index) => (
                                    <td
                                        key={index}
                                        className={cx(
                                            "p-3 text-sm text-start text-[#63626A] font-medium",
                                            isAll ? "border border-secondary" : "border-b border-secondary",
                                            col.className
                                        )}
                                    >
                                        {col.render
                                            ? col.render(item)
                                            : (item[col.accessorKey as keyof T] as React.ReactNode)}
                                    </td>
                                ))}
                            </tr>
                        );
                    })}
                </tbody>
                {footer && (
                    <tfoot>
                        {footer}
                    </tfoot>
                )}
            </table>
            {data.length === 0 && (
                <div className="p-8 text-center text-slate-500">
                    No data found
                </div>
            )}
        </div>
    );
}
