import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from "@/lib/firebase";

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9-]{2,29}$/;

export function sanitizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

function buildDefaultProfile(uid: string, username: string, displayName: string, photoURL: string | null) {
  return {
    id: uid,
    username,
    display_name: displayName.slice(0, 120),
    bio: "",
    avatar_url: photoURL ? photoURL.slice(0, 2048) : null,
    accent_color: "violet",
    font_family: "jakarta",
    layout: "stacked",
    button_style: "solid",
    background_style: "plain",
    background_video_path: null,
    background_overlay_opacity: 40,
    link_card_size: "standard",
    link_card_shape: "rounded",
    link_card_color: "accent",
    link_card_position: "center",
    link_card_opacity: 100,
    product_card_size: "standard",
    product_card_shape: "rounded",
    product_card_color: "accent",
    product_card_position: "center",
    product_card_opacity: 100,
    socials: [],
    seo_title: null,
    seo_description: null,
    campaign_banner_url: null,
    is_public: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

async function isUsernameAvailable(username: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, "usernames", username));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `usernames/${username}`);
  }
}

async function findAvailableUsername(preferred: string, uid: string): Promise<string> {
  const base = sanitizeUsername(preferred);
  const candidateBase = base.length >= 3 ? base : `creator-${uid.slice(0, 6).toLowerCase()}`;
  const trimmed = candidateBase.slice(0, 30);
  if (USERNAME_PATTERN.test(trimmed) && (await isUsernameAvailable(trimmed))) {
    return trimmed;
  }
  for (let i = 0; i < 6; i++) {
    const suffix = Math.random().toString(36).slice(2, 6);
    const maxBase = 30 - suffix.length - 1;
    const candidate = `${candidateBase.slice(0, maxBase).replace(/-+$/g, "")}-${suffix}`;
    if (USERNAME_PATTERN.test(candidate) && (await isUsernameAvailable(candidate))) {
      return candidate;
    }
  }
  return `user-${uid.slice(0, 8).toLowerCase()}`;
}

export async function ensureUserProfile(
  user: User,
  preferredUsername?: string,
  preferredDisplayName?: string,
): Promise<void> {
  const profilePath = `profiles/${user.uid}`;
  let existingProfile;
  try {
    existingProfile = await getDoc(doc(db, "profiles", user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }
  if (existingProfile.exists()) return;

  const emailPrefix = user.email?.split("@")[0] ?? `creator-${user.uid.slice(0, 6)}`;
  const rawPreferred = preferredUsername?.trim() ? sanitizeUsername(preferredUsername) : emailPrefix;
  const username = await findAvailableUsername(rawPreferred, user.uid);
  const displayName = (preferredDisplayName?.trim() || user.displayName?.trim() || username).slice(0, 120);

  const batch = writeBatch(db);
  batch.set(doc(db, "users", user.uid), {
    uid: user.uid,
    email: (user.email ?? "").slice(0, 320),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, "usernames", username), {
    username,
    profile_id: user.uid,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, "profiles", user.uid), buildDefaultProfile(user.uid, username, displayName, user.photoURL));
  batch.set(doc(db, "profiles", user.uid, "stats", "summary"), {
    profile_id: user.uid,
    viewsTotal: 0,
    clicksTotal: 0,
    productClicksTotal: 0,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  username: string,
  displayName: string,
): Promise<User> {
  const normalizedUsername = sanitizeUsername(username);
  if (!USERNAME_PATTERN.test(normalizedUsername)) {
    throw new Error("Username 3-30 karakter, hanya huruf kecil, angka, dan tanda hubung.");
  }

  const available = await isUsernameAvailable(normalizedUsername);
  if (!available) {
    throw new Error("Username sudah dipakai. Silakan pilih username lain.");
  }

  const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  const finalDisplayName = (displayName.trim() || normalizedUsername).slice(0, 120);
  await updateProfile(credential.user, { displayName: finalDisplayName });
  await ensureUserProfile(credential.user, normalizedUsername, finalDisplayName);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Email atau password salah.";
    case "auth/email-already-in-use":
      return "Email sudah terdaftar. Silakan masuk.";
    case "auth/weak-password":
      return "Password minimal 6 karakter.";
    case "auth/invalid-email":
      return "Format email tidak valid.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Coba beberapa saat lagi.";
    case "auth/popup-closed-by-user":
      return "Jendela login Google ditutup.";
    case "auth/operation-not-allowed":
      return "Login Email/Password belum diaktifkan di Firebase Console. Gunakan Login Google atau aktifkan provider Email/Password.";
    default:
      if (error instanceof Error && error.message && !error.message.startsWith("Firebase:")) {
        return error.message;
      }
      return "Terjadi kesalahan autentikasi. Silakan coba lagi.";
  }
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
}

const FirebaseContext = createContext<FirebaseContextValue>({ user: null, authReady: false });

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const value = useMemo(() => ({ user, authReady }), [user, authReady]);
  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebaseAuth(): FirebaseContextValue {
  return useContext(FirebaseContext);
}
