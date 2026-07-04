import notiSound from "../../assets/sfx/notification.ogg"


/*
export default function PaperView() {
  const clickRef = useRef<HTMLAudioElement | null>(null);
  const nextRef = useRef<HTMLAudioElement | null>(null);
  const bookmarkRef = useRef<HTMLAudioElement | null>(null);

  const playSound = (ref: React.RefObject<HTMLAudioElement | null>) => {
    const audio = ref.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play();
  };

  const setAnswer = (value: any) => {
    playSound(clickRef);
    setPaperState((prev) => {
      const updated = structuredClone(prev);
      updated.sections[sectionIndex].questions[questionIndex].userAnswer = value;
      return updated;
    });
  };

  function goNext() {
    playSound(nextRef);
    // your existing goNext logic...
  }

  const toggleBookmark = () => {
    playSound(bookmarkRef);
    setBookmarks((prev) => {
      if (prev.includes(questionKey)) {
        return prev.filter((k) => k !== questionKey);
      }
      return [...prev, questionKey];
    });
  };

  return (
    <>
      <audio ref={clickRef} src={clickSound} preload="auto" />
      <audio ref={nextRef} src={nextSound} preload="auto" />
      <audio ref={bookmarkRef} src={bookmarkSound} preload="auto" />
    </>
  );
}
*/


import { useEffect, useState, useRef } from "react";

import {
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Info,
} from "lucide-react";

export type NotificationType =
    | "success"
    | "warning"
    | "danger"
    | "info";

export interface NotificationData {

    id: number;

    title: string;

    description?: string;

    type: NotificationType;

    duration: number;

    onRemove: () => void;

}

export default function Notification({

    id,

    title,

    description,

    type,

    duration,

    onRemove,

}: NotificationData) {

    const notificationRef = useRef<HTMLAudioElement | null>(null);

      const playSound = (ref: React.RefObject<HTMLAudioElement | null>) => {
        const audio = ref.current;
        if (!audio) return;
        audio.currentTime = 0;
        audio.play();
    };

    const [visible, setVisible] = useState(true);

    useEffect(() => {

        playSound(notificationRef)

        const timer = setTimeout(() => {

            setVisible(false);

            setTimeout(onRemove, 250);

        }, duration);

        return () => clearTimeout(timer);

    }, []);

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

        <div
            className={`notification ${type} ${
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

    );

}