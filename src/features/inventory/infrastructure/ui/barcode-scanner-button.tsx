'use client';

import { useState, useEffect, useId } from 'react';
import { toast } from 'sonner';
import { useBarcodeScanner } from '@/lib/use-barcode-scanner';
import { Button } from '@/components/ui/button';
import { ScanBarcode, X, Loader2 } from 'lucide-react';

interface BarcodeScannerButtonProps {
  onCodeDetected: (code: string) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function BarcodeScannerButton({
  onCodeDetected,
  disabled,
  label,
  className,
  variant = 'outline',
  size = 'icon',
}: BarcodeScannerButtonProps) {
  const [open, setOpen] = useState(false);
  const rawId = useId();
  const readerId = `barcode-reader-${rawId.replace(/:/g, '')}`;

  const { isScanning, start, stop } = useBarcodeScanner({
    elementId: readerId,
    onCodeDetected: (code) => {
      setOpen(false);
      onCodeDetected(code);
    },
    onError: (error) => {
      toast.error(error || 'No se pudo iniciar la cámara');
      setOpen(false);
    },
  });

  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      void start();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        void stop();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      void stop();
    };
  }, [open, start, stop]);

  const handleClose = () => {
    void stop();
    setOpen(false);
  };

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        disabled={disabled}
        className={className}
        aria-label={label || 'Escanear código de barras'}
      >
        <ScanBarcode className="h-4 w-4" />
        {label && <span className="ml-2">{label}</span>}
      </Button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Escáner de código de barras"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="bg-background border rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-2">
                <ScanBarcode className="h-4 w-4 text-primary" />
                <h2 className="font-semibold text-sm">
                  Escanear código de barras
                </h2>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={handleClose}
                aria-label="Cerrar escáner"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="p-4 space-y-3">
              <div
                id={readerId}
                className="w-full min-h-[240px] rounded-xl overflow-hidden bg-muted flex items-center justify-center"
              >
                {!isScanning && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Iniciando cámara...
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Apuntá la cámara al código de barras o QR del producto.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
