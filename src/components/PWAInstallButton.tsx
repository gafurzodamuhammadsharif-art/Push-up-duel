import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { TranslationDictionary } from '../i18n/translations';

interface PWAInstallButtonProps {
  t: TranslationDictionary;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#121722] text-xs font-semibold text-[#F3F5F8] transition-colors hover:border-[#10B981] hover:text-white whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[38px] px-3 py-1.5' : 'min-h-[44px] px-4 py-2'
        }`}
      >
        <Download className="h-3.5 w-3.5 text-[#34D399]" />
        <span>{t.common.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#121722] text-xs font-semibold text-[#F3F5F8] transition-colors hover:border-[#10B981] whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[38px] px-3 py-1.5' : 'min-h-[44px] px-4 py-2'
          }`}
        >
          <Download className="h-3.5 w-3.5 text-[#34D399]" />
          <span>{t.common.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#121722] p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-white">
                {t.common.iosInstallTitle}
              </h3>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{t.common.iosInstallSteps}</p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[44px] w-full rounded-full bg-[#0E131D] border border-white/15 py-2 text-sm font-semibold text-white hover:bg-white/5"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
