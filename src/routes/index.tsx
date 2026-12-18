import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect } from "react";
import { registerOfflineShell } from "@/lib/register-sw";

// The editor uses the camera, canvas, OCR and PDF engines, which only exist on the device,
// so it loads after the page reaches the browser.
const VisaHobeApp = lazy(() => import("@/components/VisaHobeApp"));

const description =
  "VisaHOBe - real-time AI workspace and document editor built for visa workflows, contracts, Drive, and forms.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VisaHOBe" },
      { name: "description", content: description },
      { property: "og:title", content: "VisaHOBe" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Splash() {
  return (
    <div className="grid h-[100dvh] w-full place-items-center bg-white">
      <h1 className="g-gradient-text text-[28px] font-semibold tracking-tight">VisaHOBe</h1>
    </div>
  );
}

function Index() {
  useEffect(() => {
    void registerOfflineShell();
  }, []);

  return (
    <ClientOnly fallback={<Splash />}>
      <Suspense fallback={<Splash />}>
        <VisaHobeApp />
      </Suspense>
    </ClientOnly>
  );
}
