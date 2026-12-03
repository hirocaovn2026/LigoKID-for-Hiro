import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        aria-label="Cài ứng dụng lên điện thoại Android"
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          compact
            ? 'min-h-[44px] px-3.5 py-2 text-xs bg-sky-600 text-white hover:bg-sky-700'
            : 'min-h-[44px] px-4 py-2.5 text-sm bg-sky-600 text-white hover:bg-sky-700 shadow-xs'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Cài Android' : 'Cài lên Android'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="install-guide-title"
                    className="text-base font-bold text-slate-900"
                  >
                    Cài LingoKids VN lên điện thoại
                  </h3>
                  <p className="text-xs text-slate-500">
                    Học offline không cần trình duyệt, toàn màn hình cho bé
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn cài đặt"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 list-decimal pl-5">
                <li>
                  Mở ứng dụng này bằng trình duyệt <strong>Safari</strong> trên iPhone/iPad.
                </li>
                <li>
                  Nhấn nút <strong>Chia sẻ (Share)</strong> ở thanh dưới cùng.
                </li>
                <li>
                  Chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong> rồi nhấn Thêm.
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 list-decimal pl-5">
                <li>
                  Mở đường dẫn ứng dụng trên <strong>Google Chrome</strong> của điện thoại Android.
                </li>
                <li>
                  Nhấn biểu tượng <strong>⋮ (ba chấm)</strong> ở góc trên bên phải trình duyệt.
                </li>
                <li>
                  Chọn <strong>Cài đặt ứng dụng</strong> hoặc <strong>Thêm vào màn hình chính</strong> để bé mở như app Android độc lập.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
