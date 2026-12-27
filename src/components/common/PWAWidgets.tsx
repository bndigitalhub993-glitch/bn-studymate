import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'sidebar' | 'compact' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'sidebar'
            ? 'w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#A78BFA]/60 bg-[#F5F0FF] px-3 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#EDE6FF] transition-colors whitespace-nowrap'
            : 'inline-flex items-center gap-2 rounded-lg border border-[#A78BFA]/60 bg-[#F5F0FF] px-3.5 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#EDE6FF] transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5 text-[#6D28D9]" />
        Install {APP_CONFIG.name}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'sidebar'
              ? 'w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#E9E1F2] bg-white px-3 py-2 text-xs font-medium text-[#241B35] hover:bg-[#F5F0FF] transition-colors whitespace-nowrap'
              : 'inline-flex items-center gap-2 rounded-lg border border-[#E9E1F2] bg-white px-3.5 py-2 text-xs font-medium text-[#241B35] hover:bg-[#F5F0FF] transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Download className="w-3.5 h-3.5 text-[#6D28D9]" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181026]/45 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#E9E1F2] bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-bold text-[#241B35]">
                  Install {APP_CONFIG.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close guide"
                  className="p-1 text-[#756B82] hover:text-[#241B35] rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#756B82] list-decimal list-inside">
                <li>Tap the <strong className="text-[#241B35]">Share</strong> icon in Safari.</li>
                <li>Scroll down and tap <strong className="text-[#241B35]">Add to Home Screen</strong>.</li>
                <li>Confirm with <strong className="text-[#241B35]">Add</strong> to launch full screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg border border-[#A78BFA] bg-[#F5F0FF] px-3 py-2 text-xs font-medium text-[#4C1D95]"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#6D28D9]" />
      Offline Mode — Viewing cached {APP_CONFIG.name} data
    </div>
  );
};
