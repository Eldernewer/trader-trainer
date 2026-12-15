import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Download, ExternalLink, Share2 } from 'lucide-react';
import { SessionAnalytics } from '../engine/analytics';
import { ReplaySession } from '../types/trading';
import {
  buildShareCopy,
  copyImageBlobToClipboard,
  copyTextToClipboard,
  downloadShareBlob,
  generateShareCardBlob,
  PRODUCT_NAME,
  PRODUCT_URL,
} from '../utils/shareCard';

interface ShareResultButtonProps {
  session: ReplaySession;
  stats: SessionAnalytics;
  sessionTitle?: string;
  username?: string;
  rank?: number;
  totalRanked?: number;
  variant?: 'modal' | 'table';
  title?: string;
}

const POPOVER_WIDTH = 288;
const POPOVER_EST_HEIGHT = 330;

export const ShareResultButton: React.FC<ShareResultButtonProps> = ({
  session,
  stats,
  sessionTitle,
  username,
  rank,
  totalRanked,
  variant = 'modal',
  title = '分享本局战绩',
}) => {
  const [open, setOpen] = useState(false);
  const [shareBlob, setShareBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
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
    }),
    [session, stats, effectiveTitle, username, rank, totalRanked]
  );

  const shareCopy = useMemo(() => buildShareCopy(sharePayload), [sharePayload]);

  const shareFilename = useMemo(() => {
    const pctTag = `${stats.returnPct >= 0 ? 'plus' : 'minus'}${Math.abs(stats.returnPct).toFixed(1)}pct`;
    return `trader-trainer-btc-${pctTag}.png`;
  }, [stats.returnPct]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Invalidate cached PNG if title, stats, username, or rank changes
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
      setNotice('战绩图生成失败，仍可继续分享文案');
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
    setNotice(null);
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
      const url = `https://t.me/share/url?url=${encodeURIComponent(PRODUCT_URL)}&text=${encodeURIComponent(shareCopy)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }

    const blob = await ensureShareImageReady();

    if (platform === 'instagram') {
      if (blob) downloadShareBlob(blob, shareFilename);
      await copyTextToClipboard(shareCopy);
      setNotice('战绩图已保存、文案已复制，前往 Instagram 上传图片并粘贴文案即可');
      return;
    }

    if (blob) {
      downloadShareBlob(blob, shareFilename);
      const copiedImg = await copyImageBlobToClipboard(blob);
      const nameMap = { twitter: 'X', threads: 'Threads', telegram: 'Telegram' };
      setNotice(
        copiedImg
          ? `战绩图已复制并保存，在 ${nameMap[platform]} 输入框按 ⌘V / Ctrl+V 即可贴图`
          : `战绩图已自动保存至下载目录，可直接拖入 ${nameMap[platform]} 发帖`
      );
    } else {
      setNotice('已跳转分享页并预填产品与战绩文案');
    }
  };

  const handleNativeShare = async () => {
    const blob = await ensureShareImageReady();
    try {
      const shareData: ShareData = {
        title: `${PRODUCT_NAME} 复盘战绩`,
        text: shareCopy,
        url: PRODUCT_URL,
      };
      if (blob && typeof File !== 'undefined') {
        const file = new File([blob], shareFilename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          shareData.files = [file];
        }
      }
      await navigator.share(shareData);
      setNotice('已调起系统分享面板');
    } catch {
      // User cancelled native share sheet
    }
  };

  const handleCopyCaptionOnly = async () => {
    const ok = await copyTextToClipboard(shareCopy);
    setNotice(ok ? '已复制战绩文案与产品链接' : '浏览器禁止剪贴板写入，请重试');
  };

  const handleDownloadCardOnly = async () => {
    const blob = await ensureShareImageReady();
    if (blob) {
      downloadShareBlob(blob, shareFilename);
      setNotice('战绩图已保存至本地下载目录');
    }
  };

  const btnClass =
    variant === 'table'
      ? `arch-share-btn ${open ? 'active' : ''}`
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
        <Share2 size={variant === 'table' ? 13 : 16} />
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
            <div className="share-popover-head">
              <span>分享战绩</span>
              <small className={shareBlob ? 'ready' : ''}>
                {generating
                  ? '正在静默生成战绩图...'
                  : shareBlob
                  ? '战绩图已就绪'
                  : '自动生成战绩图'}
              </small>
            </div>

            <div className="share-platform-list">
              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('twitter')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </span>
                <span className="share-platform-meta">
                  <strong>X (Twitter)</strong>
                  <small>跳转发帖 · 预填文案 + 自动备好战绩图</small>
                </span>
                <ExternalLink size={12} className="share-ext-icon" />
              </button>

              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('instagram')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg
                    width="14"
                    height="14"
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
                <span className="share-platform-meta">
                  <strong>Instagram</strong>
                  <small>保存战绩图 + 复制文案并跳转</small>
                </span>
                <ExternalLink size={12} className="share-ext-icon" />
              </button>

              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('threads')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg
                    width="14"
                    height="14"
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
                <span className="share-platform-meta">
                  <strong>Threads</strong>
                  <small>跳转发帖 · 预填文案 + 自动备好战绩图</small>
                </span>
                <ExternalLink size={12} className="share-ext-icon" />
              </button>

              <button
                type="button"
                className="share-platform-item"
                onClick={() => handleSharePlatform('telegram')}
              >
                <span className="share-platform-icon" aria-hidden="true">
                  <svg
                    width="14"
                    height="14"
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
                <span className="share-platform-meta">
                  <strong>Telegram</strong>
                  <small>跳转分享 · 预填文案 + 自动备好战绩图</small>
                </span>
                <ExternalLink size={12} className="share-ext-icon" />
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  className="share-platform-item"
                  onClick={handleNativeShare}
                >
                  <span className="share-platform-icon" aria-hidden="true">
                    <Share2 size={14} />
                  </span>
                  <span className="share-platform-meta">
                    <strong>系统分享（附带原图）</strong>
                    <small>直接带图分享至微信、隔空投送等</small>
                  </span>
                  <ExternalLink size={12} className="share-ext-icon" />
                </button>
              )}
            </div>

            <div className="share-util-row">
              <button type="button" onClick={handleCopyCaptionOnly}>
                <Copy size={12} /> 复制文案
              </button>
              <button type="button" onClick={handleDownloadCardOnly}>
                <Download size={12} /> 保存战绩图
              </button>
            </div>

            {notice && <div className="share-popover-notice">{notice}</div>}
          </div>,
          document.body
        )}
    </>
  );
};
