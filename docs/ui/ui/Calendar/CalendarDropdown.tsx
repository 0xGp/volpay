"use client";

import React, { useState } from "react";

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_OF_WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export interface DateRangeValue {
    from?: Date;
    to?: Date;
}

export interface CalendarDropdownProps {
    /** Single date mode */
    onDateSelect?: (date: Date) => void;
    /** Range mode – fires whenever from or to changes */
    onRangeSelect?: (range: DateRangeValue) => void;
    mode?: "single" | "range";
    onClose?: () => void;
}

function toCalKey(y: number, m: number, d: number) {
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function compareDate(
    y1: number, m1: number, d1: number,
    y2: number, m2: number, d2: number
) {
    if (y1 !== y2) return y1 - y2;
    if (m1 !== m2) return m1 - m2;
    return d1 - d2;
}

export const CalendarDropdown: React.FC<CalendarDropdownProps> = ({
    onDateSelect,
    onRangeSelect,
    mode = "single",
    onClose: _onClose,
}) => {
    const today = new Date();

    const [current, setCurrent] = useState({
        year: today.getFullYear(),
        month: today.getMonth(),
    });

    // Single mode state
    const [selectedDate, setSelectedDate] = useState<{ year: number; month: number; day: number } | null>(null);
    const [lastSelection, setLastSelection] = useState<{ year: number; month: number; day: number } | null>(null);

    // Range mode state
    const [rangeFrom, setRangeFrom] = useState<{ year: number; month: number; day: number } | null>(null);
    const [rangeTo, setRangeTo] = useState<{ year: number; month: number; day: number } | null>(null);
    // hover target for live range preview
    const [hoverDay, setHoverDay] = useState<{ year: number; month: number; day: number } | null>(null);

    const changeMonth = (dir: number) => {
        setCurrent((prev) => {
            let { year, month } = prev;
            month += dir;
            if (month > 11) { month = 0; year++; }
            if (month < 0) { month = 11; year--; }
            return { year, month };
        });
    };

    // ── Single mode handlers ─────────────────────────────────────────────────
    const handleSingleDayClick = (day: number) => {
        if (selectedDate) setLastSelection({ ...selectedDate });
        const newSel = { year: current.year, month: current.month, day };
        setSelectedDate(newSel);
        onDateSelect?.(new Date(newSel.year, newSel.month, newSel.day));
    };

    // ── Range mode handlers ──────────────────────────────────────────────────
    const handleRangeDayClick = (day: number) => {
        const clicked = { year: current.year, month: current.month, day };

        if (!rangeFrom || (rangeFrom && rangeTo)) {
            // Start a fresh range
            setRangeFrom(clicked);
            setRangeTo(null);
            onRangeSelect?.({ from: new Date(clicked.year, clicked.month, clicked.day) });
        } else {
            // We have a "from" — now set "to", ensuring from ≤ to
            const cmp = compareDate(
                clicked.year, clicked.month, clicked.day,
                rangeFrom.year, rangeFrom.month, rangeFrom.day
            );
            const [newFrom, newTo] = cmp < 0 ? [clicked, rangeFrom] : [rangeFrom, clicked];
            setRangeFrom(newFrom);
            setRangeTo(newTo);
            setHoverDay(null);
            onRangeSelect?.({
                from: new Date(newFrom.year, newFrom.month, newFrom.day),
                to: new Date(newTo.year, newTo.month, newTo.day),
            });
            // Auto-close after selecting the end date
            setTimeout(() => {
                _onClose?.();
            }, 100);
        }
    };

    // Check if a day falls within the highlighted range (including hover preview)
    const getRangeMeta = (day: number): { isFrom: boolean; isTo: boolean; inRange: boolean } => {
        if (!rangeFrom) return { isFrom: false, isTo: false, inRange: false };

        const anchor = rangeFrom;
        const endpoint = rangeTo ?? hoverDay;

        const dCmp = endpoint
            ? compareDate(day, current.month, current.year, endpoint.day, endpoint.month, endpoint.year)
            : null;

        const isFrom = anchor.day === day && anchor.month === current.month && anchor.year === current.year;
        const isTo = !!rangeTo && rangeTo.day === day && rangeTo.month === current.month && rangeTo.year === current.year;

        if (!endpoint) return { isFrom, isTo, inRange: false };

        const [lo, hi] =
            compareDate(anchor.year, anchor.month, anchor.day, endpoint.year, endpoint.month, endpoint.day) <= 0
                ? [anchor, endpoint]
                : [endpoint, anchor];

        const cmpLo = compareDate(current.year, current.month, day, lo.year, lo.month, lo.day);
        const cmpHi = compareDate(current.year, current.month, day, hi.year, hi.month, hi.day);
        const inRange = cmpLo >= 0 && cmpHi <= 0;

        return { isFrom, isTo, inRange };
    };

    // ── Grid calculations ────────────────────────────────────────────────────
    const firstDay = new Date(current.year, current.month, 1).getDay();
    const startOffset = (firstDay + 6) % 7; // Mon-first
    const daysInMonth = new Date(current.year, current.month + 1, 0).getDate();
    const daysInPrev = new Date(current.year, current.month, 0).getDate();
    const totalCells = startOffset + daysInMonth;
    const trailingDays = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);

    // ── Display date header (single mode) ────────────────────────────────────
    const dispDay = selectedDate ? String(selectedDate.day).padStart(2, '0') : String(today.getDate()).padStart(2, '0');
    const dispMonth = selectedDate ? String(selectedDate.month + 1).padStart(2, '0') : String(today.getMonth() + 1).padStart(2, '0');
    const dispYear = selectedDate ? selectedDate.year : today.getFullYear();




    return (
        <div className="bg-white z-9999 relative rounded-xl border border-slate-200 p-3 w-[300px] select-none">

            {mode === "single" ? (
                /* ── Single mode header ── */
                <>
                    <div className="flex items-center gap-1.5 text-md font-semibold text-slate-800 mb-4 tracking-wide">
                        <span>{dispDay}</span>
                        <span className="text-slate-300 font-light">/</span>
                        <span>{dispMonth}</span>
                        <span className="text-slate-300 font-light">/</span>
                        <span>{dispYear}</span>
                    </div>

                    <div className="flex items-center justify-between mb-3.5">
                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    const t = new Date();
                                    setCurrent({ year: t.getFullYear(), month: t.getMonth() });
                                    const todaySel = { year: t.getFullYear(), month: t.getMonth(), day: t.getDate() };
                                    if (selectedDate) setLastSelection({ ...selectedDate });
                                    setSelectedDate(todaySel);
                                    onDateSelect?.(new Date(todaySel.year, todaySel.month, todaySel.day));
                                }}
                                className="text-[#1C1C1C] bg-[#0000000D] font-regular px-2 py-1 rounded-lg border-none cursor-pointer transition-colors duration-150 text-sm"
                            >
                                Today
                            </button>
                            <button
                                onClick={() => {
                                    if (!lastSelection) return;
                                    setCurrent({ year: lastSelection.year, month: lastSelection.month });
                                    setSelectedDate({ ...lastSelection });
                                    onDateSelect?.(new Date(lastSelection.year, lastSelection.month, lastSelection.day));
                                }}
                                disabled={!lastSelection}
                                className="text-sm font-regular bg-[#0000000D] px-2 py-1 rounded-lg border-none transition-colors duration-150 disabled:opacity-40"
                            >
                                Last selection
                            </button>
                        </div>
                        {/* Month nav */}
                        <MonthNav current={current} onChange={changeMonth} />
                    </div>
                </>
            ) : (
                /* ── Range mode header ── */
                <>
                    <div className="flex items-center gap-1.5 text-sm font-regular text-slate-800 mb-4 tracking-wide">
                        <span>{dispDay}</span>
                        <span className="text-slate-300 font-light">/</span>
                        <span>{dispMonth}</span>
                        <span className="text-slate-300 font-light">/</span>
                        <span>{dispYear}</span>
                    </div>

                    <div className="flex items-center justify-between mb-2">
                        <div className="flex gap-1">
                            <button
                                onClick={() => {
                                    const t = new Date();
                                    setCurrent({ year: t.getFullYear(), month: t.getMonth() });
                                    const todaySel = { year: t.getFullYear(), month: t.getMonth(), day: t.getDate() };
                                    if (selectedDate) setLastSelection({ ...selectedDate });
                                    setSelectedDate(todaySel);
                                    onDateSelect?.(new Date(todaySel.year, todaySel.month, todaySel.day));
                                }}
                                className="text-[#1C1C1C] bg-[#0000000D] font-regular px-2 py-1.5 rounded-lg border-none cursor-pointer transition-colors duration-150 text-xs"
                            >
                                Today
                            </button>
                            <button
                                onClick={() => {
                                    if (!lastSelection) return;
                                    setCurrent({ year: lastSelection.year, month: lastSelection.month });
                                    setSelectedDate({ ...lastSelection });
                                    onDateSelect?.(new Date(lastSelection.year, lastSelection.month, lastSelection.day));
                                }}
                                disabled={!lastSelection}
                                className="text-xs font-regular bg-[#0000000D] px-2 py-1.5 rounded-lg border-none transition-colors duration-150 disabled:opacity-40"
                            >
                                Last selection
                            </button>
                        </div>
                        {/* Month nav */}
                        <MonthNav current={current} onChange={changeMonth} />
                    </div>
                </>

            )}

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-0.5">
                {/* Day-of-week headers */}
                {DAYS_OF_WEEK.map((d) => (
                    <div key={d} className="text-center text-[11.5px] font-medium text-slate-400 pb-2 pt-1 tracking-wide">
                        {d}
                    </div>
                ))}

                {/* Previous month (trailing) */}
                {Array.from({ length: startOffset }, (_, i) => daysInPrev - startOffset + 1 + i).map((d, i) => (
                    <div key={`prev-${i}`} className="h-[34px] flex items-center justify-center text-[13px] text-slate-300 rounded-lg">
                        {d}
                    </div>
                ))}

                {/* Current month */}
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                    const isToday =
                        today.getFullYear() === current.year &&
                        today.getMonth() === current.month &&
                        today.getDate() === d;

                    if (mode === "single") {
                        const isSel =
                            selectedDate?.year === current.year &&
                            selectedDate?.month === current.month &&
                            selectedDate?.day === d;

                        return (
                            <div
                                key={d}
                                onClick={() => handleSingleDayClick(d)}
                                className={`h-[34px] flex items-center justify-center text-[13px] rounded-lg cursor-pointer transition-colors duration-100 ${isSel
                                    ? "bg-primary/10 text-primary font-semibold"
                                    : isToday
                                        ? "bg-brand-primary text-white font-semibold"
                                        : "text-slate-700 hover:bg-slate-100"
                                    }`}
                            >
                                {d}
                            </div>
                        );
                    }

                    // Range mode
                    const { isFrom, isTo, inRange } = getRangeMeta(d);
                    const isEndpoint = isFrom || isTo;

                    return (
                        <div
                            key={d}
                            onClick={() => handleRangeDayClick(d)}
                            onMouseEnter={() => rangeFrom && !rangeTo && setHoverDay({ year: current.year, month: current.month, day: d })}
                            onMouseLeave={() => setHoverDay(null)}
                            className={`h-[34px] flex items-center justify-center text-[13px] cursor-pointer transition-colors duration-75 ${isEndpoint
                                ? "bg-brand-primary text-white font-semibold rounded-lg"
                                : inRange
                                    ? "bg-brand-primary/15 text-brand-primary font-medium rounded-none"
                                    : isToday
                                        ? "bg-slate-100 text-slate-700 font-semibold rounded-lg"
                                        : "text-slate-700 hover:bg-slate-100 rounded-lg"
                                }`}
                        >
                            {d}
                        </div>
                    );
                })}

                {/* Next month (leading) */}
                {Array.from({ length: trailingDays }, (_, i) => i + 1).map((d, i) => (
                    <div key={`next-${i}`} className="h-[34px] flex items-center justify-center text-[13px] text-slate-300 rounded-lg">
                        {d}
                    </div>
                ))}
            </div>
        </div>
    );
};

// ── Shared month navigation ───────────────────────────────────────────────────
const MonthNav: React.FC<{
    current: { year: number; month: number };
    onChange: (dir: number) => void;
}> = ({ current, onChange }) => (
    <div className="flex items-center gap-0">
        <button
            onClick={() => onChange(-1)}
            className="w-7 h-7 rounded-lg border-none bg-transparent text-black cursor-pointer flex items-center justify-center text-base transition-colors duration-150 hover:bg-slate-100"
        >
            ‹
        </button>
        <span className="text-[13px] font-medium text-slate-700 min-w-[70px] text-center">
            {MONTHS[current.month]} {current.year}
        </span>
        <button
            onClick={() => onChange(1)}
            className="w-7 h-7 rounded-lg border-none bg-transparent text-black cursor-pointer flex items-center justify-center text-base transition-colors duration-150 hover:bg-slate-100"
        >
            ›
        </button>
    </div>
);

export default CalendarDropdown;
