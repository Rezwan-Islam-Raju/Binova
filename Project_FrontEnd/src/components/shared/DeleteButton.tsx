"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog, dangerButtonClass, secondaryButtonClass } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { cn } from "@/lib/utils";

export function DeleteButton({
  label = "Delete",
  title = "Delete record?",
  description,
  onConfirm,
  onDeleted,
  disabled = false,
  variant = "danger",
  className,
}: {
  label?: string;
  title?: string;
  description: string;
  onConfirm: () => Promise<void>;
  onDeleted?: () => void;
  disabled?: boolean;
  variant?: "danger" | "secondary";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useMutation(onConfirm, {
    success: "Deleted successfully.",
    onSuccess: () => {
      setOpen(false);
      onDeleted?.();
    },
  });

  return (
    <>
      <button
        type="button"
        disabled={disabled || pending}
        onClick={() => setOpen(true)}
        className={cn(variant === "danger" ? dangerButtonClass : secondaryButtonClass, className)}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
        {label}
      </button>

      <ConfirmDialog
        open={open}
        title={title}
        description={description}
        confirmLabel={label}
        danger
        busy={pending}
        onCancel={() => !pending && setOpen(false)}
        onConfirm={() => void run()}
      />
    </>
  );
}
