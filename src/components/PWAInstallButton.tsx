import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstalled, isIOS, canPromptNative, promptInstall } = usePWAInstall();
  const [iosModalOpen, setIosModalOpen] = useState(false);

  if (isInstalled) return null;

  async function handleClick() {
    if (canPromptNative) {
      await promptInstall();
      return;
    }
    if (isIOS) {
      setIosModalOpen(true);
      return;
    }
    // Fallback helpful guidance modal if browser hasn't fired prompt yet
    setIosModalOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install Rent Kr App"
        className={`inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors ${
          compact ? 'h-9 px-2.5 text-xs' : 'h-9 px-3 text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>Install App</span>
      </button>

      {iosModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Rent Kr App"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Rent Kr"
                  className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Install Rent Kr PWA</h3>
                  <p className="text-[11px] text-slate-500">Full-screen app experience on any device</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIosModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-slate-700 dark:text-slate-300 space-y-2.5 list-decimal list-inside">
                <li>
                  Tap the <Share className="w-3.5 h-3.5 inline mx-0.5 text-sky-600" /> <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and select <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch Rent Kr full-screen.
                </li>
              </ol>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Open your browser menu (<strong>⋮</strong> in Chrome/Edge) and choose <strong>Install Rent Kr</strong> or <strong>Add to Home Screen</strong> for instant full-screen access and offline caching.
              </p>
            )}

            <button
              type="button"
              onClick={() => setIosModalOpen(false)}
              className="rk-btn-primary w-full text-xs py-2"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
