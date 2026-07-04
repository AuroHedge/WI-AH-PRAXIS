import { useEffect, useState } from "react";

import Notification from "./Notification";

import type { NotificationData } from "./Notification"

import "./Notifications.css";

interface NotifyEvent {

    title: string;

    description?: string;

    type?: "success" | "warning" | "danger" | "info";

    duration?: number;

}

export default function NotificationCenter() {

    const [notifications, setNotifications] = useState<NotificationData[]>([]);

    useEffect(() => {

        function handleNotify(event: Event) {

            const custom =
                event as CustomEvent<NotifyEvent>;

            const detail = custom.detail;

            const id = Date.now() + Math.random();

            setNotifications((prev) => [

                ...prev,

                {
                    id,

                    title: detail.title,

                    description: detail.description,

                    type: detail.type ?? "info",

                    duration: detail.duration ?? 5000,

                    onRemove: () => removeNotification(id),
                },

            ]);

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

    function removeNotification(id: number) {

        setNotifications((prev) =>
            prev.filter((n) => n.id !== id)
        );

    }

    return (

        <div className="notification-center">

            {notifications.map((notification) => (

                <Notification
                    key={notification.id}
                    {...notification}
                />

            ))}

        </div>

    );

}