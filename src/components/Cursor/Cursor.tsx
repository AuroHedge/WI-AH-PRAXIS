import { useEffect, useState } from "react";

export default function Cursor() {
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const move = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <>
      <div
        style={{
          position: "fixed",
          top: pos.y,
          left: pos.x,
          width: 8,
          height: 8,
          background: "#6842bd",
          borderRadius: "50%",
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
          zIndex: 9999,
        }}
      />

      <div
        style={{
          position: "fixed",
          top: pos.y,
          left: pos.x,
          width: 28,
          height: 28,
          border: "1px solid rgba(104,66,189,0.5)",
          borderRadius: "50%",
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
          zIndex: 9998,
          transition: "all 0.08s linear",
        }}
      />
    </>
  );
}