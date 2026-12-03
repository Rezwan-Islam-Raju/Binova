import { useEffect } from "react";

type UseModalA11yOptions = {
  busy?: boolean;
  lockScroll?: boolean;
};

export function useModalA11y(
  open: boolean,
  onClose: () => void,
  options: UseModalA11yOptions = {},
) {
  const { busy = false, lockScroll = true } = options;

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    if (lockScroll) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (lockScroll) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [open, onClose, busy, lockScroll]);
}
