import type { ElementType, ReactNode } from "react";

import { useReveal } from "@/hooks/use-reveal";
import { cn } from "@/lib/utils";

export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: ElementType;
}) {
  const { ref, shown } = useReveal<HTMLDivElement>(delay);
  return (
    <Tag ref={ref} data-shown={shown} className={cn("rise", className)}>
      {children}
    </Tag>
  );
}