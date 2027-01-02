import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Upload,
  QrCode,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface RealQrScannerProps {
  onScan: (decodedText: string) => void | Promise<void>;
  disabled?: boolean;
}

type FacingMode = 'environment' | 'user';

export const RealQrScanner: React.FC<RealQrScannerProps> = ({
  onScan,
  disabled = false,
}) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';

  const rawId = useId();
  const readerId = `winhub-qr-live-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const fileReaderId = `winhub-qr-file-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onScanRef = useRef(onScan);
  const lastDecodedRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const mountedRef = useRef(true);

  const [isScanning, setIsScanning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [readingFile, setReadingFile] = useState(false);
  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [cameraIds, setCameraIds] = useState<string[]>([]);
  const [activeCameraIdx, setActiveCameraIdx] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const cleanupVideoTracks = () => {
    if (typeof document === 'undefined') return;
    const container = document.getElementById(readerId);
    const videos = container?.querySelectorAll('video') ?? [];
    videos.forEach((video) => {
      const stream = video.srcObject as MediaStream | null;
      if (stream && typeof stream.getTracks === 'function') {
        stream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // ignore
          }
        });
      }
      video.srcObject = null;
    });
  };

  const stopCamera = async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
      } catch {
        // Ignore stop errors if track already ended
      }
      try {
        instance.clear();
      } catch {
        // Ignore clear errors if DOM already unmounted
      }
    }
    cleanupVideoTracks();
    if (mountedRef.current) {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      void stopCamera();
    };
  }, []);

  const handleDecoded = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned || disabled) return;
    const now = Date.now();
    // 3-second anti-duplicate debounce to avoid spamming check-in for a held QR code
    if (
      lastDecodedRef.current.text === cleaned &&
      now - lastDecodedRef.current.time < 3000
    ) {
      return;
    }
    lastDecodedRef.current = { text: cleaned, time: now };
    void onScanRef.current(cleaned);
  };

  const formatCameraError = (err: unknown): string => {
    const raw =
      typeof err === 'string'
        ? err
        : err instanceof Error
          ? `${err.name}: ${err.message}`
          : String(err ?? '');

    if (/NotAllowedError|Permission|denied/i.test(raw)) {
      return t('admin.cameraDenied');
    }
    if (/NotFoundError|no camera|Requested device not found|device not found/i.test(raw)) {
      return t('admin.cameraNotFound');
    }
    if (/NotReadableError|TrackStartError|could not start/i.test(raw)) {
      return t('admin.cameraBusy');
    }
    if (/secure context|https/i.test(raw)) {
      return t('admin.cameraInsecure');
    }
    return isAr
      ? 'تعذر تشغيل الكاميرا. تأكد من الصلاحيات أو استخدم رفع صورة رمز QR.'
      : 'Could not start the camera. Check permissions or upload a QR image instead.';
  };

  const ensureVideoPlayback = async () => {
    if (typeof document === 'undefined') return;
    const container = document.getElementById(readerId);
    const video = container?.querySelector('video');
    if (!video) return;

    video.setAttribute('playsinline', 'true');
    video.setAttribute('webkit-playsinline', 'true');
    video.muted = true;
    video.autoplay = true;

    if (video.readyState < 1) {
      await new Promise<void>((resolve) => {
        const onMeta = () => {
          video.removeEventListener('loadedmetadata', onMeta);
          resolve();
        };
        video.addEventListener('loadedmetadata', onMeta, { once: true });
        setTimeout(resolve, 1200);
      });
    }

    if (video.paused) {
      try {
        await video.play();
      } catch {
        // Ignore autoplay race if browser already started playback
      }
    }
  };

  const startCamera = async (targetFacing: FacingMode = facingMode, cameraIdOverride?: string) => {
    setCameraError(null);

    const isLocalhost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === '[::1]');

    if (typeof window !== 'undefined' && !window.isSecureContext && !isLocalhost) {
      setCameraError(t('admin.cameraInsecure'));
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(t('admin.cameraNotFound'));
      return;
    }

    setStarting(true);
    await stopCamera();

    try {
      let resolvedCameraId = cameraIdOverride;
      let discoveredIds: string[] = [];
      if (!resolvedCameraId) {
        try {
          const devices = await Html5Qrcode.getCameras();
          if (mountedRef.current && devices.length > 0) {
            discoveredIds = devices.map((d) => d.id);
            setCameraIds(discoveredIds);
          }
        } catch {
          // Fall back to facingMode constraint
        }
      }

      const scanConfig = {
        fps: 10,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          const minEdge = Math.max(200, Math.min(viewfinderWidth || 320, viewfinderHeight || 240));
          const size = Math.max(150, Math.min(240, Math.floor(minEdge * 0.65)));
          return { width: size, height: size };
        },
      };

      const candidateConfigs: Array<string | MediaTrackConstraints> = resolvedCameraId
        ? [resolvedCameraId]
        : [
            { facingMode: { ideal: targetFacing } },
            ...(discoveredIds.length > 0 ? [discoveredIds[0]] : []),
            { facingMode: targetFacing === 'environment' ? 'user' : 'environment' },
          ];

      let started = false;
      let lastErr: unknown = null;

      for (const candidate of candidateConfigs) {
        const instance = new Html5Qrcode(readerId, { verbose: false });
        scannerRef.current = instance;
        try {
          await instance.start(
            candidate,
            scanConfig,
            (decodedText) => {
              handleDecoded(decodedText);
            },
            () => {
              // Ignore per-frame "QR code not found" ticks
            },
          );
          await ensureVideoPlayback();
          started = true;
          break;
        } catch (err) {
          lastErr = err;
          await stopCamera();
          // If permission was explicitly denied, do not retry other cameras
          const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err ?? '');
          if (/NotAllowedError|Permission|denied/i.test(raw)) {
            throw err;
          }
        }
      }

      if (!started) {
        throw lastErr ?? new Error('NotFoundError');
      }

      if (mountedRef.current) {
        setIsScanning(true);
      } else {
        await stopCamera();
      }
    } catch (err) {
      await stopCamera();
      if (mountedRef.current) {
        setCameraError(formatCameraError(err));
      }
    } finally {
      if (mountedRef.current) {
        setStarting(false);
      }
    }
  };

  const handleSwitchCamera = async () => {
    if (cameraIds.length > 1) {
      const nextIdx = (activeCameraIdx + 1) % cameraIds.length;
      setActiveCameraIdx(nextIdx);
      await startCamera(facingMode, cameraIds[nextIdx]);
      return;
    }
    const nextFacing: FacingMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (isScanning) {
      await startCamera(nextFacing);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCameraError(null);
    setReadingFile(true);
    let fileScanner: Html5Qrcode | null = null;
    try {
      fileScanner = new Html5Qrcode(fileReaderId, { verbose: false });
      const decodedText = await fileScanner.scanFile(file, false);
      // Force fresh dispatch when uploading an image explicitly
      lastDecodedRef.current = { text: '', time: 0 };
      handleDecoded(decodedText);
    } catch {
      if (mountedRef.current) {
        setCameraError(t('admin.qrImageReadError'));
      }
    } finally {
      if (fileScanner) {
        try {
          fileScanner.clear();
        } catch {
          // ignore
        }
      }
      if (mountedRef.current) {
        setReadingFile(false);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Hidden dedicated container for decoding uploaded QR images without interrupting live camera */}
      <div id={fileReaderId} className="hidden" aria-hidden="true" />

      {/* Live Viewfinder Stage — always keeps real layout dimensions so video element never mounts in display:none */}
      <div className="relative rounded-2xl bg-[#141830] aspect-[16/9] overflow-hidden flex items-center justify-center">
        <div
          id={readerId}
          className={`absolute inset-0 w-full h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover [&_#qr-shaded-region]:border-[#141830]/60! transition-opacity duration-200 ${
            isScanning || starting ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />

        {!isScanning && (
          <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-2xl border-2 border-white/20 flex items-center justify-center">
              {starting ? (
                <Loader2 className="w-12 h-12 text-[#F49A38] animate-spin" />
              ) : (
                <QrCode className="w-16 h-16 text-white/35" />
              )}
              <span className="absolute top-0 start-0 w-5 h-5 border-t-4 border-s-4 border-[#F49A38] rounded-ts-lg" />
              <span className="absolute top-0 end-0 w-5 h-5 border-t-4 border-e-4 border-[#F49A38] rounded-te-lg" />
              <span className="absolute bottom-0 start-0 w-5 h-5 border-b-4 border-s-4 border-[#F49A38] rounded-bs-lg" />
              <span className="absolute bottom-0 end-0 w-5 h-5 border-b-4 border-e-4 border-[#F49A38] rounded-be-lg" />
            </div>
            <p className="text-xs sm:text-sm font-semibold text-white/75 max-w-sm">
              {starting ? t('common.loading') : t('admin.scannerIdleHint')}
            </p>
          </div>
        )}

        {isScanning && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          >
            <div className="relative w-44 h-44 sm:w-52 sm:h-52">
              <div className="absolute top-2 inset-x-2 h-0.5 bg-[#F49A38] shadow-[0_0_12px_#F49A38] animate-scan-laser" />
              <span className="absolute top-0 start-0 w-6 h-6 border-t-4 border-s-4 border-[#F49A38] rounded-ts-lg" />
              <span className="absolute top-0 end-0 w-6 h-6 border-t-4 border-e-4 border-[#F49A38] rounded-te-lg" />
              <span className="absolute bottom-0 start-0 w-6 h-6 border-b-4 border-s-4 border-[#F49A38] rounded-bs-lg" />
              <span className="absolute bottom-0 end-0 w-6 h-6 border-b-4 border-e-4 border-[#F49A38] rounded-be-lg" />
            </div>
          </div>
        )}
      </div>

      {/* Real Scanner Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        {!isScanning ? (
          <button
            type="button"
            disabled={starting || disabled}
            onClick={() => void startCamera(facingMode)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow disabled:opacity-60 cursor-pointer"
          >
            {starting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
            <span>{t('admin.startCamera')}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void stopCamera()}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#DC2626] text-white text-sm font-bold hover:bg-[#B91C1C] cursor-pointer"
          >
            <CameraOff className="w-4 h-4" />
            <span>{t('admin.stopCamera')}</span>
          </button>
        )}

        <button
          type="button"
          disabled={starting || disabled}
          onClick={() => void handleSwitchCamera()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4F5F9] border border-[#E5E7EB] text-[#202648] text-xs sm:text-sm font-bold hover:border-[#F49A38] disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{t('admin.switchCamera')}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />
        <button
          type="button"
          disabled={readingFile || disabled}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-[#202648] text-xs sm:text-sm font-bold hover:border-[#F49A38] disabled:opacity-50 cursor-pointer"
        >
          {readingFile ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#F49A38]" />
          ) : (
            <Upload className="w-4 h-4 text-[#F49A38]" />
          )}
          <span>{t('admin.uploadQrImage')}</span>
        </button>
      </div>

      {isScanning && (
        <p className="text-xs font-semibold text-[#15803D]">
          {t('admin.scanningHint')}
        </p>
      )}

      {cameraError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs sm:text-sm font-semibold flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      )}
    </div>
  );
};
