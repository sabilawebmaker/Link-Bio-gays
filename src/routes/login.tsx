import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Link2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatFirebaseAuthError,
  registerWithEmail,
  sanitizeUsername,
  signInWithEmail,
  signInWithGoogle,
  useFirebaseAuth,
} from "@/lib/firebase-auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Masuk & Daftar — CreatorBio" },
      {
        name: "description",
        content: "Masuk atau daftar akun CreatorBio untuk membuat dan mengelola halaman bio Anda.",
      },
      { property: "og:title", content: "Masuk & Daftar — CreatorBio" },
      {
        property: "og:description",
        content: "Masuk atau daftar akun untuk mengelola halaman bio CreatorBio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LoginPage,
});

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const { user, authReady } = useFirebaseAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in? Go straight to the dashboard.
  useEffect(() => {
    if (authReady && user) {
      void navigate({ to: "/admin", replace: true });
    }
  }, [authReady, user, navigate]);

  async function handleGoogle() {
    setBusy(true);
    try {
      await signInWithGoogle();
      void navigate({ to: "/admin", replace: true });
    } catch (error) {
      toast.error(formatFirebaseAuthError(error));
      setBusy(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "register") {
        await registerWithEmail(email, password, username, displayName);
        toast.success("Akun berhasil dibuat!");
      } else {
        await signInWithEmail(email, password);
      }
      void navigate({ to: "/admin", replace: true });
    } catch (error) {
      toast.error(formatFirebaseAuthError(error));
      setBusy(false);
    }
  }

  const isRegister = mode === "register";

  return (
    <div className="page-glow flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-soft">
            <Link2 className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">CreatorBio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isRegister
              ? "Buat akun baru untuk halaman bio pribadi Anda."
              : "Masuk untuk mengelola halaman bio Anda."}
          </p>
        </div>

        <div className="rounded-3xl border bg-card p-6 shadow-card">
          {/* Mode switcher */}
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={
                "rounded-lg py-2 text-sm font-medium transition-colors " +
                (!isRegister
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={
                "rounded-lg py-2 text-sm font-medium transition-colors " +
                (isRegister
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              Daftar Akun
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            disabled={busy}
            onClick={() => void handleGoogle()}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
            Lanjutkan dengan Google
          </Button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            atau dengan email
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={isRegister ? "Minimal 6 karakter" : "Password Anda"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={isRegister ? 6 : undefined}
              />
            </div>

            {isRegister ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="username">Username</Label>
                  <div className="flex items-center gap-2">
                    <span className="select-none text-sm text-muted-foreground">/</span>
                    <Input
                      id="username"
                      placeholder="nama-anda"
                      value={username}
                      onChange={(e) =>
                        setUsername(sanitizeUsername(e.target.value))
                      }
                      required
                      pattern="[a-z0-9][a-z0-9-]{2,29}"
                      title="3-30 karakter: huruf kecil, angka, dan tanda hubung"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Halaman publik Anda:{" "}
                    <span className="font-medium">/{username || "username"}</span>
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="displayName">Nama Tampilan</Label>
                  <Input
                    id="displayName"
                    placeholder="Nama lengkap atau nama brand"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={120}
                  />
                </div>
              </>
            ) : null}

            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isRegister ? "Daftar Akun" : "Masuk"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          CreatorBio — satu halaman untuk semua tautan Anda.
        </p>
      </div>
    </div>
  );
}
