import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Loader2, Trash2, X } from 'lucide-react';

interface CapturedShot {
  id: string;
  file: File;
  thumbUrl: string;
}

interface MultiShotCameraModalProps {
  isOpen: boolean;
  existingCount: number;
  maxTotal: number;
  language: 'en' | 'ta';
  onClose: () => void;
  onDone: (capturedFiles: File[]) => void;
  onFallbackDeviceCamera: () => void;
}

export const MultiShotCameraModal: React.FC<MultiShotCameraModalProps> = ({
  isOpen,
  existingCount,
  maxTotal,
  language,
  onClose,
  onDone,
  onFallbackDeviceCamera,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [shots, setShots] = useState<CapturedShot[]>([]);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [flashActive, setFlashActive] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const totalCount = existingCount + shots.length;
  const isAtLimit = totalCount >= maxTotal;

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      setShots([]);
      setCameraError(null);
      setIsStartingCamera(false);
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraError(
          language === 'ta'
            ? 'நேரடி கேமரா ஆதரிக்கப்படவில்லை — சாதன கேமராவைப் பயன்படுத்தவும்.'
            : 'Live camera unavailable here — use Device Camera fallback below.'
        );
        return;
      }

      setIsStartingCamera(true);
      setCameraError(null);

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            language === 'ta'
              ? 'கேமரா அனுமதி கிடைக்கவில்லை — சாதன கேமராவைப் பயன்படுத்தவும்.'
              : 'Camera access blocked or unavailable — open Device Camera instead.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsStartingCamera(false);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, language]);

  if (!isOpen) return null;

  const handleCaptureShot = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) return;
    if (isAtLimit || isCapturing) return;

    setIsCapturing(true);
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 120);

    try {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(vw, vh));
      const targetW = Math.max(1, Math.round(vw * scale));
      const targetH = Math.max(1, Math.round(vh * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, targetW, targetH);

      const thumbUrl = canvas.toDataURL('image/jpeg', 0.45);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9)
      );
      if (!blob) return;

      const file = new File([blob], `fuelhub-shot-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });

      setShots((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          thumbUrl,
        },
      ]);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleRemoveShot = (id: string) => {
    setShots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleFinish = () => {
    const capturedFiles = shots.map((s) => s.file);
    stopCameraStream();
    onDone(capturedFiles);
  };

  const handleCancel = () => {
    stopCameraStream();
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black flex flex-col justify-between"
      role="dialog"
      aria-modal="true"
      aria-label="In-App Continuous Camera"
    >
      {/* Top Counter Bar */}
      <div className="px-4 py-3 bg-black/85 border-b border-white/10 flex items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-[#EAD2AC] shrink-0" />
          <span className="text-sm font-black tracking-wide">
            {language === 'ta'
              ? `எடுத்த படங்கள்: ${totalCount} / ${maxTotal}`
              : `Photos Taken: ${totalCount} / ${maxTotal}`}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCancel}
          aria-label="Close camera"
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Rear Camera Viewfinder */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-black">
        {cameraError ? (
          <div className="max-w-xs mx-auto p-5 rounded-2xl bg-[#18181B] border border-white/15 text-center space-y-4">
            <p className="text-sm font-bold text-white leading-relaxed">
              {cameraError}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  onClose();
                  onFallbackDeviceCamera();
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#560B0B] text-[#EAD2AC] font-extrabold text-sm cursor-pointer"
              >
                {language === 'ta' ? 'சாதன கேமராவை திறக்கவும்' : 'Open Device Camera'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="w-full py-2.5 px-4 rounded-xl bg-white/10 text-white font-bold text-xs cursor-pointer"
              >
                {language === 'ta' ? 'ரத்து செய்' : 'Cancel'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {isStartingCamera && (
              <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2 text-white">
                <Loader2 className="w-7 h-7 animate-spin text-[#EAD2AC]" />
                <span className="text-xs font-bold">
                  {language === 'ta' ? 'கேமரா திறக்கிறது...' : 'Starting camera...'}
                </span>
              </div>
            )}
            {flashActive && (
              <div className="absolute inset-0 bg-white/75 pointer-events-none" />
            )}
          </>
        )}
      </div>

      {/* Bottom Thumbnail Strip + Capture & Done Controls */}
      {!cameraError && (
        <div className="bg-black/90 border-t border-white/10 p-3.5 safe-pb space-y-3">
          {shots.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {shots.map((shot, idx) => (
                <div
                  key={shot.id}
                  className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-[#EAD2AC]/60 bg-white/5"
                >
                  <img
                    src={shot.thumbUrl}
                    alt={`Shot ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-0.5 left-0.5 px-1 rounded bg-black/75 text-white text-[9px] font-black leading-tight">
                    {existingCount + idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveShot(shot.id)}
                    aria-label={`Remove captured shot ${idx + 1}`}
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 hover:bg-[#DC2626] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {isAtLimit && (
            <p className="text-center text-xs font-bold text-[#EAD2AC]">
              {language === 'ta'
                ? `அதிகபட்சம் ${maxTotal} படங்கள் எடுத்தாகிவிட்டது — Done அழுத்தவும்`
                : `Maximum ${maxTotal} photos reached — tap Done`}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCaptureShot}
              disabled={isStartingCamera || isAtLimit || isCapturing}
              className="py-3.5 px-4 rounded-2xl bg-[#EAD2AC] hover:brightness-95 active:scale-[0.98] text-[#560B0B] font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-45"
            >
              <Camera className="w-5 h-5 shrink-0" />
              <span>{language === 'ta' ? 'படம் எடு' : 'Capture Photo'}</span>
            </button>

            <button
              type="button"
              onClick={handleFinish}
              className="py-3.5 px-4 rounded-2xl bg-[#560B0B] hover:bg-[#3B0606] active:scale-[0.98] border border-[#EAD2AC]/50 text-[#EAD2AC] font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Check className="w-5 h-5 shrink-0" />
              <span>
                {language === 'ta'
                  ? `முடிந்தது (${shots.length})`
                  : `Done (${shots.length})`}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
