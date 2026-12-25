import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { waitForAuthReady } from "@/lib/firebase";

/**
 * Auth gate for the whole /admin subtree.
 * Runs client-side only (ssr: false) because Firebase Auth restores sessions in the browser.
 */
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const user = await waitForAuthReady();
    if (!user) {
      throw redirect({ to: "/login", replace: true });
    }
  },
  component: () => <Outlet />,
});
