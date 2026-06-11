import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun, RotateCcw } from 'lucide-react';
import { useBoard } from './lib/store';
import type { Theme, VariantId } from './lib/types';
import { AuroraBoard } from './variants/aurora/AuroraBoard';
import { CarbonBoard } from './variants/carbon/CarbonBoard';
import { AtelierBoard } from './variants/atelier/AtelierBoard';

const VARIANTS: { id: VariantId; label: string }[] = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'carbon', label: 'Carbon' },
  { id: 'atelier', label: 'Atelier' },
];

/** `?variant=aurora|carbon|atelier` pins a variant (used by the per-port dev scripts). */
function pinnedVariant(): VariantId | null {
  const v = new URLSearchParams(window.location.search).get('variant');
  return VARIANTS.some((x) => x.id === v) ? (v as VariantId) : null;
}

export default function App() {
  const hydrated = useBoard((s) => s.hydrated);
  const hydrate = useBoard((s) => s.hydrate);
  const resetBoard = useBoard((s) => s.resetBoard);

  const pinned = pinnedVariant();
  const [variant, setVariant] = useState<VariantId>(
    () => pinned ?? ((localStorage.getItem('hp-kanban-variant') as VariantId) || 'aurora'),
  );
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem('hp-kanban-theme') as Theme) || 'dark',
  );

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.variant = variant;
    localStorage.setItem('hp-kanban-theme', theme);
    if (!pinned) localStorage.setItem('hp-kanban-variant', variant);
  }, [theme, variant, pinned]);

  if (!hydrated) return null;

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={variant}
          className="variant-stage"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.012 }}
          transition={{ duration: 0.28, ease: [0.2, 0.9, 0.3, 1] }}
        >
          {variant === 'aurora' && <AuroraBoard />}
          {variant === 'carbon' && <CarbonBoard />}
          {variant === 'atelier' && <AtelierBoard />}
        </motion.div>
      </AnimatePresence>

      {/* Demo-only chrome: variant switcher. Delete when you adopt one variant. */}
      <div className="shell-pill" role="toolbar" aria-label="Demo controls">
        {!pinned &&
          VARIANTS.map((v) => (
          <button
            key={v.id}
            className={`shell-tab ${variant === v.id ? 'is-active' : ''}`}
            onClick={() => setVariant(v.id)}
          >
            {variant === v.id && (
              <motion.span
                layoutId="shell-tab-glow"
                className="shell-tab-bg"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="shell-tab-label">{v.label}</span>
          </button>
        ))}
        {!pinned && <span className="shell-sep" />}
        <button
          className="shell-icon"
          aria-label="Toggle theme"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <button className="shell-icon" aria-label="Reset demo data" onClick={resetBoard}>
          <RotateCcw size={14} />
        </button>
      </div>
    </>
  );
}
