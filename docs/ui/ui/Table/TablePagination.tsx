import React from "react";

interface TablePaginationProps {
    currentPage: number;
    totalItems: number;
    pageSize: number;
    onPageChange: (page: number) => void;
}

export function TablePagination({
    currentPage,
    totalItems,
    pageSize,
    onPageChange,
}: TablePaginationProps) {
    const totalPages = Math.ceil(totalItems / pageSize);
    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalItems);

    return (
        <div className="p-4 border-t border-[#F3F3F3] flex items-center justify-between">
            <span className="text-sm text-slate-500">
                Showing {startItem} to {endItem} of {totalItems} results
            </span>
            <div className="flex gap-2">
                <button
                    className="px-3 py-1 border border-[#F3F3F3] rounded-md text-sm hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-slate-600"
                    disabled={currentPage === 1}
                    onClick={() => onPageChange(currentPage - 1)}
                >
                    Previous
                </button>
                <button
                    className="px-3 py-1 border border-[#F3F3F3] rounded-md text-sm hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-slate-600"
                    disabled={currentPage === totalPages}
                    onClick={() => onPageChange(currentPage + 1)}
                >
                    Next
                </button>
            </div>
        </div>
    );
}
