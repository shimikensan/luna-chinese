import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const ZALO_PHONE_DISPLAY = '091 574 2269';
const ZALO_PHONE_RAW = '0915742269';
const ZALO_URL = `https://zalo.me/${ZALO_PHONE_RAW}`;

export default function ZaloFloatingButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(ZALO_PHONE_RAW);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div ref={containerRef} className="fixed bottom-4 right-4 z-40 flex flex-col items-end sm:bottom-5 sm:right-5">
      {/* Compact Zalo Contact Card (solid surface, zero backdrop-filter over WebGL) */}
      {open && (
        <div
          role="dialog"
          aria-label="Liên hệ giáo viên qua Zalo"
          className="mb-3 w-[272px] border border-[#0D3B31]/20 bg-white p-4 text-[#0D2621] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#0D3B31]/10 pb-3">
            <div>
              <p className="text-sm font-semibold text-[#0B241F]">Chat với giáo viên</p>
              <p className="mt-0.5 text-xs text-[#4C6D65]">Hỗ trợ giải đáp & hướng dẫn tự học</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hộp thoại Zalo"
              className="flex h-7 w-7 items-center justify-center text-[#54746C] hover:bg-[#EDF5F1] hover:text-[#0B241F]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between border border-[#0D3B31]/12 bg-[#F4F9F6] px-3 py-2">
            <div>
              <p className="text-[11px] text-[#54746C]">Số Zalo giáo viên</p>
              <p className="font-mono-tabular text-sm font-semibold text-[#0B241F]">
                {ZALO_PHONE_DISPLAY}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyNumber}
              className="inline-flex items-center gap-1 border border-[#0D3B31]/15 bg-white px-2.5 py-1.5 text-xs font-medium text-[#184037] hover:bg-[#E7F3EE]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0E6E5B]" />
                  <span>Đã chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
          </div>

          <a
            href={ZALO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex w-full items-center justify-center gap-2 bg-[#0068FF] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0055D4] whitespace-nowrap"
          >
            <span>Mở Zalo trò chuyện ngay</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {/* Floating Zalo Emblem Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Chat với giáo viên qua Zalo"
        aria-expanded={open}
        title={`Chat với giáo viên qua Zalo (${ZALO_PHONE_DISPLAY})`}
        className="group flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-[#0068FF] text-white shadow-lg transition-transform duration-150 hover:scale-105 hover:bg-[#0055D4] active:scale-95 sm:h-13 sm:w-13"
      >
        <svg
          viewBox="0 0 48 48"
          className="h-7 w-7"
          aria-hidden="true"
        >
          {/* Speech bubble silhouette */}
          <path
            d="M24 6C13.5 6 5 13.4 5 22.6c0 5.1 2.7 9.7 7 12.8l-1.9 6.2 6.8-3.2c2.2.7 4.6 1 7.1 1 10.5 0 19-7.4 19-16.8S34.5 6 24 6z"
            fill="#FFFFFF"
          />
          {/* Crisp Zalo wordmark inside bubble */}
          <text
            x="24"
            y="26.5"
            textAnchor="middle"
            fill="#0068FF"
            fontSize="12.5"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, Arial, sans-serif"
            letterSpacing="-0.3"
          >
            Zalo
          </text>
        </svg>
      </button>
    </div>
  );
}
