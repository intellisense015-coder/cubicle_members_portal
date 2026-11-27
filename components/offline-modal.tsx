"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Modal } from "@/components/ui";
import HairlineRouter from "@/components/hairline-router";

export function OfflineModal() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    return () => {
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, []);

  const retry = useCallback(() => {
    setOffline(!navigator.onLine);
    if (navigator.onLine) window.location.reload();
  }, []);

  return <Modal open={offline} title="No internet connection" onClose={() => undefined} size="sm" hideHeader className="offline-modal-card">
    <div className="flex flex-col items-center px-2 py-4 text-center sm:px-6 sm:py-7">
      <div className="mb-4 flex h-32 w-40 items-center justify-center" aria-hidden="true">
        <HairlineRouter style={{ width: "150px", height: "120px" }} />
      </div>
      <h2 className="display text-2xl font-extrabold text-ink sm:text-3xl">No internet connection</h2>
      <p className="mt-3 max-w-sm text-sm leading-6 text-muted">The Members Portal needs an internet connection to load your workspace data. Check your connection and try again.</p>
      <Button type="button" className="mt-6 min-h-12 w-full max-w-xs" onClick={retry}>Try again</Button>
    </div>
  </Modal>;
}
