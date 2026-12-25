import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import type { Profile } from "@/lib/types";

/**
 * Draft state that admin editor pages push while the user types, so the live
 * preview reflects unsaved edits immediately. Cleared on save / unmount.
 */
export interface PreviewDraft {
  profile?: Partial<Profile>;
  avatarUrl?: string | null;
  backgroundVideoUrl?: string | null;
}

interface PreviewDraftValue {
  draft: PreviewDraft;
  setDraft: (patch: PreviewDraft) => void;
  clearDraft: () => void;
}

const PreviewDraftContext = createContext<PreviewDraftValue | null>(null);

export function PreviewDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraftState] = useState<PreviewDraft>({});

  const setDraft = useCallback((patch: PreviewDraft) => {
    setDraftState((prev) => {
      const next: PreviewDraft = { ...prev };
      if (patch.profile) next.profile = { ...prev.profile, ...patch.profile };
      if (patch.avatarUrl !== undefined) next.avatarUrl = patch.avatarUrl;
      if (patch.backgroundVideoUrl !== undefined) next.backgroundVideoUrl = patch.backgroundVideoUrl;
      return next;
    });
  }, []);

  const clearDraft = useCallback(() => setDraftState({}), []);

  const value = useMemo(() => ({ draft, setDraft, clearDraft }), [draft, setDraft, clearDraft]);
  return <PreviewDraftContext.Provider value={value}>{children}</PreviewDraftContext.Provider>;
}

export function usePreviewDraft(): PreviewDraftValue {
  const ctx = useContext(PreviewDraftContext);
  if (!ctx) throw new Error("usePreviewDraft harus dipakai di dalam PreviewDraftProvider.");
  return ctx;
}
