"use client";

import { Download } from "lucide-react";
import { secondaryButtonClass } from "@/components/ui";
import { cn } from "@/lib/utils";

export function DownloadButton({
  href,
  label,
  newTab = false,
  className,
}: {
  href: string;
  label: string;
  newTab?: boolean;
  className?: string;
}) {
  if (!href.startsWith("/api/") || href.startsWith("/api/v1")) {
    throw new Error("DownloadButton href must be a same-origin /api/ path.");
  }

  return (
    <a
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      download={newTab ? undefined : ""}
      className={cn(secondaryButtonClass, className)}
    >
      <Download className="h-4 w-4" aria-hidden />
      {label}
    </a>
  );
}
