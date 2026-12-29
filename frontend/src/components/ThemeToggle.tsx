import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/themeContextDef';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--pc-surface-1)] border border-[var(--pc-border)] hover:border-[var(--pc-border-strong)] text-xs font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] transition-colors ${className}`}
    >
      <motion.span
        key={theme}
        initial={{ rotate: -25, opacity: 0, scale: 0.85 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="inline-flex items-center"
      >
        {isLight ? (
          <Moon className="w-3.5 h-3.5 text-[var(--pc-amber)]" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-[var(--pc-amber)]" />
        )}
      </motion.span>
      <span className="hidden sm:inline">{isLight ? 'Dark' : 'Light'}</span>
    </button>
  );
}
