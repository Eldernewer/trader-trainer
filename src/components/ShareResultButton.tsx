import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Share2 } from 'lucide-react';
import { SessionAnalytics } from '../engine/analytics';
import { useI18n } from '../i18n/I18nContext';
import { ReplaySession } from '../types/trading';
import {
  buildShareCopy,
  copyImageBlobToClipboard,
  copyTextToClipboard,
  downloadShareBlob,
  generateShareCardBlob,
  getProductShareUrl,
  PRODUCT_NAME,
} from '../utils/shareCard';

interface ShareResultButtonProps {
  session: ReplaySession;
  stats: SessionAnalytics;
  sessionTitle?: string;
  username?: string;
  rank?: number;
  totalRanked?: number;
  variant?: 'modal' | 'table' | 'button';
  label?: string;
  title?: string;
}

const POPOVER_WIDTH = 192;
const POPOVER_EST_HEIGHT = 220;

export const ShareResultButton: React.FC<ShareResultButtonProps> = ({
  session,
  stats,
  sessionTitle,
  username,
  rank,
  totalRanked,
  variant = 'modal',
  label,
  title = '分享战绩',
}) => {
  const { lang, tr } = useI18n();
  const [open, setOpen] = useState(false);
  const [shareBlob, setShareBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const effectiveTitle = (sessionTitle ?? session.name).trim() || session.name;

  const sharePayload = useMemo(
    () => ({
      session,
      stats,
      sessionTitle: effectiveTitle,
      username: username?.trim() || undefined,
      rank,
      totalRanked,
      lang,
    }),
    [session, stats, effectiveTitle, username, rank, totalRanked, lang]
  );

  const shareCopy = useMemo(() => buildShareCopy(sharePayload), [sharePayload]);

  const shareFilename = useMemo(() => {
    const pctTag = `${stats.returnPct >= 0 ? 'plus' : 'minus'}${Math.abs(stats.returnPct).toFixed(1)}pct`;
    return `trader-trainer-btc-${pctTag}.png`;
  }, [stats.returnPct]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    setShareBlob(null);
  }, [sharePayload]);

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
      if (
        buttonRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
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

  const ensureShareImageReady = async (): Promise<Blob | null> => {
    if (shareBlob) return shareBlob;
    setGenerating(true);
    try {
      const blob = await generateShareCardBlob(sharePayload);
      setShareBlob(blob);
      return blob;
    } catch {
      return null;
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextOpen = !open;
    if (nextOpen) {
      updatePopoverPosition();
    }
    setOpen(nextOpen);
    if (nextOpen && !shareBlob && !generating) {
      void ensureShareImageReady();
    }
  };

  const handleSharePlatform = async (
    platform: 'twitter' | 'instagram' | 'threads' | 'telegram'
  ) => {
    // Open target platform synchronously in click handler to avoid popup blockers
    if (platform === 'twitter') {
      const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareCopy)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (platform === 'instagram') {
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    } else if (platform === 'threads') {
      const url = `https://www.threads.net/intent/post?text=${encodeURIComponent(shareCopy)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (platform === 'telegram') {
      const shareUrl = getProductShareUrl(lang);
      const url = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareCopy)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }

    setOpen(false);
    const blob = await ensureShareImageReady();

    if (platform === 'instagram') {
      if (blob) downloadShareBlob(blob, shareFilename);
      await copyTextToClipboard(shareCopy);
      return;
    }

    if (blob) {
      downloadShareBlob(blob, shareFilename);
      await copyImageBlobToClipboard(blob);
    }
  };

  const handleNativeShare = async () => {
    setOpen(false);
    const blob = await ensureShareImageReady();
    try {
      const shareData: ShareData = {
        title: `${PRODUCT_NAME} ${lang === 'en' ? 'Replay Report' : '复盘战绩'}`,
        text: shareCopy,
        url: getProductShareUrl(lang),
      };
      if (blob && typeof File !== 'undefined') {
        const file = new File([blob], shareFilename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          shareData.files = [file];
        }
      }
      await navigator.share(shareData);
    } catch {
      // User cancelled native share sheet
    }
  };

  const btnClass =
    variant === 'table'
      ? `arch-share-btn ${open ? 'active' : ''}`
      : variant === 'button'
        ? `share-labeled-btn ${open ? 'active' : ''}`
        : `icon-share-btn ${open ? 'active' : ''}`;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={btnClass}
        onClick={handleToggle}
        title={title}
        aria-label={title}
        aria-expanded={open}
      >
        <Share2 size={variant === 'table' ? 13 : variant === 'button' ? 14 : 16} />
        {variant === 'button' && <span>{label ?? tr('分享', 'Share')}</span>}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            className="share-popover share-popover-fixed"
            role="menu"
            style={{
              top: pos.top,
              left: pos.left,
              transform: pos.openUp ? 'translateY(-100%)' : 'none',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="share-platform-list">
              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('twitter')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </span>
                <span className="share-platform-label">{tr('X (推特)', 'X (Twitter)')}</span>
                <ExternalLink size={11} className="share-ext-icon" />
              </button>

              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('instagram')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </span>
                <span className="share-platform-label">Instagram</span>
                <ExternalLink size={11} className="share-ext-icon" />
              </button>

              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('threads')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" />
                  </svg>
                </span>
                <span className="share-platform-label">Threads</span>
                <ExternalLink size={11} className="share-ext-icon" />
              </button>

              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('telegram')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 2L11 13" />
                    <path d="M22 2L15 22L11 13L2 9L22 2Z" />
                  </svg>
                </span>
                <span className="share-platform-label">Telegram</span>
                <ExternalLink size={11} className="share-ext-icon" />
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  className="share-platform-item"
                  onClick={handleNativeShare}
                >
                  <span className="share-platform-icon" aria-hidden="true">
                    <Share2 size={13} />
                  </span>
                  <span className="share-platform-label">{tr('更多平台', 'More')}</span>
                  <ExternalLink size={11} className="share-ext-icon" />
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
