"use client";

import { useEffect, useRef, useState } from "react";
import type React from "react";

const PAGE_WIDTH = 1280;

/** Renders a page at desktop width and scales it down to fit its column. */
export function ScaledFrame({
  src,
  title,
  height,
}: {
  src: string;
  title: string;
  height: number;
}): React.ReactElement {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / PAGE_WIDTH));
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} dir="ltr" className="w-full overflow-hidden rounded-lg border border-border" style={{ height: height * scale }}>
      <iframe
        src={src}
        title={title}
        className="block origin-top-left border-0 bg-background"
        style={{ width: PAGE_WIDTH, height, transform: `scale(${scale})` }}
      />
    </div>
  );
}
