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
  const onCodeRef = useRef(onCodeDetected);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onCodeRef.current = onCodeDetected;
    onErrorRef.current = onError;
  }, [onCodeDetected, onError]);

  const stop = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setIsScanning(false);

    if (!scanner) return;
    try {
      await scanner.stop();
    } catch {
      // Ignorar si ya estaba detenido
    }
    try {
      scanner.clear();
    } catch {
      // Ignorar si el nodo ya fue desmontado
    }
  }, []);

  const start = useCallback(async () => {
    if (scannerRef.current) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      onErrorRef.current?.(
        'La cámara no está disponible en este navegador o contexto',
      );
      return;
    }

    setIsScanning(true);
    try {
      const { Html5Qrcode: Html5QrcodeClass } = await import('html5-qrcode');
      const scanner = new Html5QrcodeClass(elementId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 150 } },
        (decodedText) => {
          void stop();
          onCodeRef.current(decodedText);
        },
        () => {
          // Errores frame-a-frame de lectura son normales mientras se apunta
        },
      );
    } catch (err) {
      scannerRef.current = null;
      setIsScanning(false);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo acceder a la cámara';
      onErrorRef.current?.(message);
    }
  }, [elementId, stop]);

  useEffect(() => {
    return () => {
      void stop();
    };
  }, [stop]);

  return { isScanning, start, stop };
}
