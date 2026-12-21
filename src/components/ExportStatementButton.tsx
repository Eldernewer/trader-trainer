import React, { useState } from 'react';
import { Check, Download } from 'lucide-react';
import { SessionAnalytics } from '../engine/analytics';
import { useI18n } from '../i18n/I18nContext';
import { ReplaySession } from '../types/trading';
import { trackEvent } from '../data/telemetryService';
import {
  buildStatementFilename,
  buildTradeStatementCsv,
  downloadTextFile,
} from '../utils/tradeExport';

interface ExportStatementButtonProps {
  session: ReplaySession;
  stats: SessionAnalytics;
  sessionTitle: string;
  title?: string;
}

export const ExportStatementButton: React.FC<ExportStatementButtonProps> = ({
  session,
  stats,
  sessionTitle,
  title,
}) => {
  const { lang, tr } = useI18n();
  const [downloaded, setDownloaded] = useState(false);

  const resolvedTitle = title ?? tr('导出交割单 (CSV / Excel)', 'Export statement (CSV / Excel)');

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const csv = buildTradeStatementCsv({ session, stats, sessionTitle, lang });
    const filename = buildStatementFilename(session, stats);
    downloadTextFile(csv, filename, 'text/csv;charset=utf-8;');
    trackEvent({
      eventType: 'statement_export',
      symbol: session.symbol,
      sessionId: session.id,
      metaFlag: 'archive_single',
    });
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 1400);
  };

  return (
    <button
      type="button"
      className={`arch-share-btn ${downloaded ? 'arch-export-ok' : ''}`}
      title={resolvedTitle}
      aria-label={resolvedTitle}
      onClick={handleDownload}
    >
      {downloaded ? <Check size={13} /> : <Download size={13} />}
    </button>
  );
};
