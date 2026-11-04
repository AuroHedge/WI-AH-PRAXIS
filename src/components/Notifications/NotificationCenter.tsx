import { useEffect, useState } from "react";

import Notification from "./Notification";

import type { NotificationData } from "./Notification"

import "./Notifications.css";

interface NotifyEvent {

    title: string;

    description?: string;

    type?: "success" | "warning" | "danger" | "info";

    duration?: number;

    confetti?: boolean;

    key?: string;

}

/**
 * Bottom-right stack.
 *
 * Keyed toasts replace each other: an XP award updates the card that is
 * already there, so a finished run reads as one number rather than a queue.
 * Replacing bumps `seq`, which remounts the card and restarts its life.
 */
export default function NotificationCenter() {

    const [notifications, setNotifications] = useState<NotificationData[]>([]);

    useEffect(() => {

        function remove(id: string) {

            setNotifications((prev) =>
                prev.filter((n) => n.id !== id)
            );

        }

        function handleNotify(event: Event) {

            const custom =
                event as CustomEvent<NotifyEvent>;

            const detail = custom.detail;

            const id = detail.key ?? String(Date.now() + Math.random());

            const entry: NotificationData = {

                id,

                title: detail.title,

                description: detail.description,

                type: detail.type ?? "info",

                duration: detail.duration ?? 6500,

                confetti: detail.confetti ?? false,

                seq: 0,

                onRemove: () => remove(id),

            };

            setNotifications((prev) => {

                const existing = prev.findIndex((item) => item.id === id);

                if (existing === -1) return [...prev, entry];

                const next = [...prev];

                next[existing] = { ...entry, seq: (prev[existing].seq ?? 0) + 1 };

                return next;

            });

        }

        window.addEventListener(
            "notify",
            handleNotify as EventListener
        );

        return () => {

            window.removeEventListener(
                "notify",
                handleNotify as EventListener
            );

        };

    }, []);

    return (

        <div className="notification-center">

            {notifications.map((notification) => (

                <Notification
                    key={`${notification.id}/${notification.seq ?? 0}`}
                    {...notification}
                />

            ))}

        </div>

    );

}
