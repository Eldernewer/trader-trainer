import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, FileSpreadsheet } from 'lucide-react';
import { SessionAnalytics } from '../engine/analytics';
import { useI18n } from '../i18n/I18nContext';
import { ReplaySession } from '../types/trading';
import { copyTextToClipboard } from '../utils/shareCard';
import {
  buildStatementFilename,
  buildTradeStatementCsv,
  buildTradeStatementMarkdown,
  downloadTextFile,
} from '../utils/tradeExport';

interface ExportStatementButtonProps {
  session: ReplaySession;
  stats: SessionAnalytics;
  sessionTitle: string;
  title?: string;
}

const POPOVER_WIDTH = 188;
const POPOVER_EST_HEIGHT = 96;

export const ExportStatementButton: React.FC<ExportStatementButtonProps> = ({
  session,
  stats,
  sessionTitle,
  title,
}) => {
  const { lang, tr } = useI18n();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<'csv' | 'ai' | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const updatePopoverPosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < POPOVER_EST_HEIGHT && rect.top > spaceBelow;
    const rawLeft = rect.right - POPOVER_WIDTH;
    const left = Math.max(12, Math.min(rawLeft, window.innerWidth - POPOVER_WIDTH - 12));
    const top = openUp ? rect.top - 8 : rect.bottom + 8;
    setPos({ top, left, openUp });
  };

  useEffect(() => {
    if (!open) return;
    updatePopoverPosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePopoverPosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open]);

  const handleDownloadCsv = (e: React.MouseEvent) => {
    e.stopPropagation();
    const csv = buildTradeStatementCsv({ session, stats, sessionTitle, lang });
    const filename = buildStatementFilename(session, stats);
    downloadTextFile(csv, filename, 'text/csv;charset=utf-8;');
    setFeedback('csv');
    window.setTimeout(() => {
      setFeedback(null);
      setOpen(false);
    }, 900);
  };

  const handleCopyMarkdown = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const md = buildTradeStatementMarkdown({ session, stats, sessionTitle, lang });
    await copyTextToClipboard(md);
    setFeedback('ai');
    window.setTimeout(() => {
      setFeedback(null);
      setOpen(false);
    }, 900);
  };

  const resolvedTitle = title ?? tr('导出交割单 / 复制给 AI 复盘', 'Export statement / Copy for AI');

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`share-trigger-btn variant-table ${open ? 'open' : ''}`}
        title={resolvedTitle}
        aria-label={resolvedTitle}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        {feedback ? <Check size={13} /> : <Download size={13} />}
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            className={`share-popover ${pos.openUp ? 'open-up' : ''}`}
            style={{
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              width: `${POPOVER_WIDTH}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="share-popover-item" onClick={handleDownloadCsv}>
              {feedback === 'csv' ? <Check size={13} /> : <FileSpreadsheet size={13} />}
              <span>
                {feedback === 'csv'
                  ? tr('已导出 CSV', 'CSV Exported')
                  : tr('导出交割单 (CSV)', 'Export CSV Statement')}
              </span>
            </button>
            <button type="button" className="share-popover-item" onClick={handleCopyMarkdown}>
              {feedback === 'ai' ? <Check size={13} /> : <Copy size={13} />}
              <span>
                {feedback === 'ai'
                  ? tr('已复制 AI 复盘', 'Copied for AI')
                  : tr('复制 AI 复盘报告', 'Copy for AI Review')}
              </span>
            </button>
          </div>,
          document.body
        )}
    </>
  );
};
