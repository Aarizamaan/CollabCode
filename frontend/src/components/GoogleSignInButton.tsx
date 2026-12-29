import { useEffect, useRef } from 'react';
import { useTheme } from '../contexts/themeContextDef';

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: { theme?: string; size?: string; width?: number; text?: string }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onCredential: (credential: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
}

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';

export function GoogleSignInButton({
  onCredential,
  text = 'continue_with',
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onCredential);
  const { theme } = useTheme();

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !containerRef.current) return;

    const render = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !containerRef.current) return false;
      containerRef.current.innerHTML = '';
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          if (res.credential) {
            callbackRef.current(res.credential);
          }
        },
      });
      gsi.renderButton(containerRef.current, {
        theme: theme === 'light' ? 'outline' : 'filled_black',
        size: 'large',
        width: 340,
        text,
      });
      return true;
    };

    if (render()) return;

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    const script = existingScript || document.createElement('script');
    if (!existingScript) {
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onLoad = () => {
      render();
    };
    script.addEventListener('load', onLoad);
    return () => {
      script.removeEventListener('load', onLoad);
    };
  }, [text, theme]);

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <div className="mt-4">
      <div className="relative flex py-2 items-center">
        <div className="flex-grow border-t border-[var(--pc-border)]" />
        <span className="flex-shrink mx-3 text-xs text-[var(--pc-text-muted)] uppercase">or</span>
        <div className="flex-grow border-t border-[var(--pc-border)]" />
      </div>
      <div ref={containerRef} className="flex justify-center mt-2" />
    </div>
  );
}

