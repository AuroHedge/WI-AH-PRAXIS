import { useEffect, useMemo, useState, useRef } from "react";
import { createPortal } from "react-dom";

import notiSound from "../../assets/sfx/notification.mp3";

import {
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Info,
} from "lucide-react";

import { playCue } from "../../lib/uiSound";

export type NotificationType =
    | "success"
    | "warning"
    | "danger"
    | "info";

export interface NotificationData {

    id: string;

    title: string;

    description?: string;

    type: NotificationType;

    duration: number;

    /** Renders the confetti burst. Only XP awards set this. */
    confetti?: boolean;

    /** Bumped when a keyed toast is replaced; restarts the timer. */
    seq?: number;

    onRemove: () => void;

}

/** Piece count is fixed so the burst reads the same on every award. */
const CONFETTI_PIECES = 72;

const CONFETTI_COLOURS = [
    "var(--accent)",
    "var(--accent-hover)",
    "var(--opri)",
    "var(--opri-hover)",
    "var(--success)",
    "rgba(var(--fg-rgb), 0.75)",
];

/**
 * Pre-computed trajectories.
 *
 * A full-screen fall: each piece gets a column, a delay and a drift, all derived
 * from its index. Deterministic on purpose — a random burst on every award would
 * make the toast jitter between captures — but spread wide enough that the whole
 * viewport fills, not just the corner the card lives in.
 */
function confettiPieces() {
    return Array.from({ length: CONFETTI_PIECES }, (_, index) => {
        const column = (index * 61) % 100;
        const drift = ((index * 37) % 160) - 80;

        return {
            id: index,
            left: column + ((index % 3) - 1) * 0.8,
            drift,
            rotate: 420 + ((index * 53) % 720),
            delay: (index % 11) * 65,
            // Slower than the original 2100–3000: the burst is meant to read as
            // a celebration, and at the old speed it was over before the eye
            // landed on the score. Nothing waits on it — it is pointer-events:
            // none and the toast dismisses independently.
            duration: 2600 + ((index * 29) % 1000),
            width: 5 + (index % 4),
            height: 9 + (index % 6),
            colour: CONFETTI_COLOURS[index % CONFETTI_COLOURS.length],
        };
    });
}

export default function Notification({

    title,

    description,

    type,

    duration,

    confetti = false,

    onRemove,

}: NotificationData) {

    const notificationRef = useRef<HTMLAudioElement | null>(null);

    const [visible, setVisible] = useState(true);

    const pieces = useMemo(() => confettiPieces(), []);

    // A keyed toast that is replaced remounts (the centre keys on `seq`), so
    // this effect only ever runs for a fresh card. Nothing sets state here
    // before the hide callback.
    useEffect(() => {

        playCue(notificationRef)

        const hide = setTimeout(() => {

            setVisible(false);

            setTimeout(onRemove, 250);

        }, duration);

        return () => clearTimeout(hide);

    }, [duration, onRemove]);

    let Icon = Info;

    switch (type) {

        case "success":
            Icon = CheckCircle2;
            break;

        case "warning":
            Icon = AlertTriangle;
            break;

        case "danger":
            Icon = XCircle;
            break;

    }

    return (

        <>

        {/* Portalled to <body>: the card clips its own overflow, and a burst that
            filled the screen from inside a 330px box would just be clipped.

            `translate` moves each piece from above the viewport to below it; the
            drift and spin are per-piece custom properties. */}

        {confetti &&
            createPortal(
                <div className="confetti-layer" aria-hidden="true">

                    {pieces.map((piece) => (

                        <i
                            key={piece.id}
                            style={{
                                ["--x" as string]: `${piece.left}%`,
                                ["--drift" as string]: `${piece.drift}px`,
                                ["--rot" as string]: `${piece.rotate}deg`,
                                ["--delay" as string]: `${piece.delay}ms`,
                                ["--dur" as string]: `${piece.duration}ms`,
                                width: `${piece.width}px`,
                                height: `${piece.height}px`,
                                background: piece.colour,
                            }}
                        />

                    ))}

                </div>,
                document.body
            )}

        <div
            className={`notification ${type} ${confetti ? "has-confetti" : ""} ${
                visible ? "show" : "hide"
            }`}
        >

            <div className="notification-content">

                <Icon
                    size={20}
                    className="notification-icon"
                />

                <div className="notification-text">

                    <div className="notification-title">

                        {title}

                    </div>

                    {description && (

                        <div className="notification-description">

                            {description}

                        </div>

                    )}

                </div>

            </div>

            <div
                className="notification-progress"
                style={{
                    animationDuration: `${duration}ms`,
                }}
            />

        <audio ref={notificationRef} src={notiSound} preload="auto" />

        </div>

        </>

    );

}
