import { useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A canvas that tilts in 3D toward the pointer. */
export function TiltFrame({
  children,
  className,
  strength = 9,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const plate = useRef<HTMLDivElement>(null);

  function move(event: React.MouseEvent<HTMLDivElement>) {
    const node = plate.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    node.style.transform = `rotateY(${x * strength}deg) rotateX(${-y * strength}deg) translateZ(18px)`;
  }

  function reset() {
    const node = plate.current;
    if (node) node.style.transform = "";
  }

  return (
    <div className={cn("tilt-stage", className)} onMouseMove={move} onMouseLeave={reset}>
      <div ref={plate} className="tilt-plate">
        {children}
      </div>
    </div>
  );
}