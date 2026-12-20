'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type { Html5Qrcode } from 'html5-qrcode';

export interface UseBarcodeScannerOptions {
  elementId: string;
  onCodeDetected: (code: string) => void;
  onError?: (error: string) => void;
}

export interface UseBarcodeScannerResult {
  isScanning: boolean;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  return 'No se pudo acceder a la cámara';
}

/**
 * Hook para escanear códigos de barras/QR con la cámara del dispositivo.
 * Carga `html5-qrcode` de forma dinámica para no incluirlo en el bundle inicial.
 */
export function useBarcodeScanner({
  elementId,
  onCodeDetected,
  onError,
}: UseBarcodeScannerOptions): UseBarcodeScannerResult {
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const sessionRef = useRef(0);
  const onCodeRef = useRef(onCodeDetected);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onCodeRef.current = onCodeDetected;
    onErrorRef.current = onError;
  }, [onCodeDetected, onError]);

  const stop = useCallback(async () => {
    sessionRef.current += 1;
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setIsScanning(false);

    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch {
      // Ignorar si ya estaba detenido o en transición
    }
    try {
      if (typeof document !== 'undefined' && document.getElementById(elementId)) {
        scanner.clear();
      }
    } catch {
      // Ignorar si el nodo ya fue desmontado
    }
  }, [elementId]);

  const start = useCallback(async () => {
    if (scannerRef.current) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      onErrorRef.current?.(
        'La cámara no está disponible en este navegador o contexto (requiere HTTPS o localhost)',
      );
      return;
    }

    const container =
      typeof document !== 'undefined' ? document.getElementById(elementId) : null;
    if (!container) return;

    const currentSession = ++sessionRef.current;
    setIsScanning(true);

    try {
      const { Html5Qrcode: Html5QrcodeClass } = await import('html5-qrcode');
      if (sessionRef.current !== currentSession) return;
      if (!document.getElementById(elementId)) return;

      const scanner = new Html5QrcodeClass(elementId);
      scannerRef.current = scanner;

      const config = { fps: 10, qrbox: { width: 250, height: 150 } };
      const onSuccess = (decodedText: string) => {
        if (sessionRef.current !== currentSession) return;
        void stop().then(() => {
          onCodeRef.current(decodedText);
        });
      };
      const onFrameError = () => {
        // Errores frame-a-frame de lectura son normales mientras se apunta
      };

      try {
        await scanner.start(
          { facingMode: 'environment' },
          config,
          onSuccess,
          onFrameError,
        );
      } catch (firstErr) {
        if (sessionRef.current !== currentSession) {
          await stop();
          return;
        }
        // Fallback para dispositivos/laptops que no exponen cámara trasera (environment)
        const cameras = await Html5QrcodeClass.getCameras().catch(() => []);
        if (cameras.length === 0) throw firstErr;
        if (sessionRef.current !== currentSession) {
          await stop();
          return;
        }
        await scanner.start(cameras[0].id, config, onSuccess, onFrameError);
      }

      if (sessionRef.current !== currentSession) {
        await stop();
      }
    } catch (err) {
      scannerRef.current = null;
      setIsScanning(false);
      if (sessionRef.current === currentSession) {
        onErrorRef.current?.(extractErrorMessage(err));
      }
    }
  }, [elementId, stop]);

  useEffect(() => {
    return () => {
      void stop();
    };
  }, [stop]);

  return { isScanning, start, stop };
}
