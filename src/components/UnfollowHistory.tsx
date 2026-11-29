import React, { useState } from "react";
import { Language, t } from "../utils/i18n";
import { clearUnfollowHistory, currentAccountLabel, loadUnfollowHistory, startOfToday } from "../utils/whitelist-manager";
import { exportUnfollowHistoryToCSV } from "../utils/utils";

interface UnfollowHistoryProps {
  lang: Language;
  // Today's count is shown against it; 0 = no limit.
  dailyLimit: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Settings panel: the logged-in account's confirmed unfollows, with CSV export.
export const UnfollowHistory = ({ lang, dailyLimit }: UnfollowHistoryProps) => {
  const [history, setHistory] = useState(() => loadUnfollowHistory());
  const account = currentAccountLabel();
  const today = history.filter(record => record.at >= startOfToday()).length;
  const lastWeek = history.filter(record => record.at >= Date.now() - 7 * DAY_MS).length;

  const handleClear = () => {
    if (confirm(t(lang, "historyClearConfirm"))) {
      clearUnfollowHistory();
      setHistory(loadUnfollowHistory());
    }
  };

  return (
    <div className="whitelist-manager unfollow-history">
      <div className="whitelist-header">
        <h4>{t(lang, "historyTitle")}{account && ` · ${account}`}</h4>
      </div>

      <div className="history-stats">
        <p>
          <span>{t(lang, "historyToday")}</span>
          <strong>{dailyLimit > 0 ? `${today} / ${dailyLimit}` : today}</strong>
        </p>
        <p>
          <span>{t(lang, "historyWeek")}</span>
          <strong>{lastWeek}</strong>
        </p>
        <p>
          <span>{t(lang, "historyTotal")}</span>
          <strong>{history.length}</strong>
        </p>
      </div>

      <div className="whitelist-actions">
        <button
          type="button"
          className="btn"
          disabled={history.length === 0}
          onClick={() => exportUnfollowHistoryToCSV(history, account?.slice(1) ?? null)}
        >
          📥 {t(lang, "historyExport")}
        </button>
        <button
          type="button"
          className="btn btn-clear"
          disabled={history.length === 0}
          onClick={handleClear}
        >
          🗑️ {t(lang, "historyClear")}
        </button>
      </div>

      <p className="history-note">{t(lang, "historyNote")}</p>
    </div>
  );
};
