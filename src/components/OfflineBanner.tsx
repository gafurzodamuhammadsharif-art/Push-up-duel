import React from 'react';
import { CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const OfflineBanner: React.FC = () => {
  const { t, isOnline, offlineMode, pendingSyncCount, syncStatusNotice } = useApp();

  if (
    isOnline &&
    pendingSyncCount === 0 &&
    syncStatusNotice === 'idle'
  ) {
    return null;
  }

  const isSyncedNotice = syncStatusNotice === 'synced';
  const isSyncingNotice = syncStatusNotice === 'syncing';

  const labelParts: string[] = [];
  if (isSyncingNotice) {
    labelParts.push(t.offline.syncingNow);
  } else if (isSyncedNotice) {
    labelParts.push(t.offline.syncComplete);
  } else if (!isOnline) {
    labelParts.push(t.common.offlineBanner);
  } else if (offlineMode !== 'none') {
    labelParts.push(t.offline.notSyncedStatus);
  }

  if (pendingSyncCount > 0 && !isSyncingNotice && !isSyncedNotice) {
    labelParts.push(`${t.offline.pendingSyncCount}: ${pendingSyncCount}`);
  }

  return (
    <div
      role="status"
      className={`fixed bottom-20 left-4 right-4 z-40 mx-auto flex max-w-md items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-lg md:bottom-4 md:left-auto md:right-4 ${
        isSyncedNotice
          ? 'border-[#10B981]/40 bg-[#0F261F] text-[#34D399]'
          : 'border-amber-500/35 bg-[#1A140B]/95 text-amber-200'
      }`}
    >
      {isSyncingNotice ? (
        <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-400" />
      ) : isSyncedNotice ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      )}
      <span className="truncate">{labelParts.join(' · ')}</span>
    </div>
  );
};
