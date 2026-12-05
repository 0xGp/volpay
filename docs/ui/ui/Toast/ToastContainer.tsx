'use client';

import { useAppSelector } from '@/store/hooks';
import { Toast } from './Toast';

export const ToastContainer = () => {
    const { notifications } = useAppSelector((state) => state.notifications);

    return (
        <div className="pointer-events-none fixed top-xl right-xl z-[9999] flex w-full max-w-fit flex-col gap-sm">
            {notifications.map((notification) => (
                <div key={notification.id} className="pointer-events-auto">
                    <Toast {...notification} />
                </div>
            ))}
        </div>
    );
};
