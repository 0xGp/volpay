'use client';

import { useEffect } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { removeNotification } from '@/store/slices/notificationSlice';
import { NotificationType } from '@/types/models/notification.types';
import { Icon } from '@/components/ui/Icon/Icon';
import clsx from 'clsx';

interface ToastProps {
    id: string;
    message: string;
    type: NotificationType;
    duration?: number;
}

const toastStyles: Record<NotificationType, string> = {
    success: 'bg-green-50 text-green-800 border-green-200',
    error: 'bg-red-50 text-red-800 border-red-200',
    warning: 'bg-yellow-50 text-yellow-800 border-yellow-200',
    info: 'bg-blue-50 text-blue-800 border-blue-200',
};

const iconNames: Record<NotificationType, string> = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info',
};

export const Toast = ({ id, message, type, duration = 5000 }: ToastProps) => {
    const dispatch = useAppDispatch();

    useEffect(() => {
        const timer = setTimeout(() => {
            dispatch(removeNotification(id));
        }, duration);

        return () => clearTimeout(timer);
    }, [id, duration, dispatch]);

    return (
        <div
            className={clsx(
                'flex items-center gap-sm p-md rounded-container border shadow-sm animate-in fade-in slide-in-from-right-4 duration-300',
                toastStyles[type]
            )}
        >
            <Icon name={iconNames[type]} size="sm" className="shrink-0" />
            <p className="text-sm font-medium flex-1">{message}</p>
            <button
                onClick={() => dispatch(removeNotification(id))}
                className="p-xs hover:bg-black/5 rounded-full transition-colors"
            >
                <Icon name="close" size="sm" />
            </button>
        </div>
    );
};
