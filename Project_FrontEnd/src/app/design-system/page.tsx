import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DesignSystemView } from "./DesignSystemView";

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <Suspense>
      <DesignSystemView />
    </Suspense>
  );
}
