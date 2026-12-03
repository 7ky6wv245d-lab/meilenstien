import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider, useAuth } from "@clerk/react";
import { dark } from "@clerk/ui/themes";
import { useQueryClient } from "@tanstack/react-query";
import { setTokenGetter } from "@/lib/api";

const appearance = {
  theme: dark,
  captcha: { theme: "dark" as const },
  variables: {
    colorPrimary: "#2d6a4f",
    colorPrimaryForeground: "#ffffff",
    colorBackground: "#161b18",
    colorForeground: "#f3f4f1",
    colorInput: "#1f2622",
    colorInputForeground: "#f3f4f1",
    colorBorder: "#3e4c43",
    fontFamily: "'Instrument Sans Variable', system-ui, sans-serif",
    borderRadius: "0.5rem",
  },
};

interface ClerkConfig {
  enabled: boolean;
  publishable_key: string;
  proxy_url: string;
}

// Registers the Clerk token getter for lib/api.ts and refreshes data when the session changes.
function AuthSync({ children }: { children: React.ReactNode }) {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const qc = useQueryClient();
  const prev = useRef<boolean | undefined>(undefined);
  setTokenGetter(isSignedIn ? () => getToken() : null);

  useEffect(() => {
    if (!isLoaded) return;
    if (prev.current !== undefined && prev.current !== isSignedIn) {
      if (isSignedIn) void qc.invalidateQueries();
      else qc.clear();
    }
    prev.current = isSignedIn;
  }, [isSignedIn, isLoaded, qc]);

  if (!isLoaded) return null;
  return <>{children}</>;
}

export default function ClerkAuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState<ClerkConfig | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async (attempt = 0): Promise<void> => {
      try {
        const cfg = (await (await fetch(`/api/clerk/config`)).json()) as ClerkConfig;
        if (cfg.enabled) {
          if (!cancelled) setConfig(cfg);
          return;
        }
      } catch {
        /* backend restarting */
      }
      if (cancelled) return;
      if (attempt >= 20) {
        setUnavailable(true);
        return;
      }
      setTimeout(() => void load(attempt + 1), 1500);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (unavailable)
    return <p style={{ padding: 24 }}>Sign-in is unavailable right now. Refresh the page to try again.</p>;
  if (!config) return null;
  return (
    <ClerkProvider
      publishableKey={config.publishable_key}
      proxyUrl={config.proxy_url || undefined}
      appearance={appearance}
      routerPush={(to: string) => navigate(to)}
      routerReplace={(to: string) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
    >
      <AuthSync>{children}</AuthSync>
    </ClerkProvider>
  );
}
