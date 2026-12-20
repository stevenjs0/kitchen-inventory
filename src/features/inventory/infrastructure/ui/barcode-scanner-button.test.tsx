// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { BarcodeScannerButton } from './barcode-scanner-button';

const mockStop = vi.fn().mockResolvedValue(undefined);
const mockClear = vi.fn();
const mockStart = vi.fn();

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class MockHtml5Qrcode {
    private elementId: string;
    isScanning = false;
    constructor(elementId: string) {
      this.elementId = elementId;
    }
    async start() {
      this.isScanning = true;
      // Simula la mutación directa del DOM que realiza html5-qrcode
      const el = document.getElementById(this.elementId);
      if (el) {
        el.innerHTML = '<video autoplay></video><canvas></canvas>';
      }
      mockStart();
    }
    async stop() {
      this.isScanning = false;
      await mockStop();
    }
    clear() {
      const el = document.getElementById(this.elementId);
      if (el) el.innerHTML = '';
      mockClear();
    }
    static async getCameras() {
      return [{ id: 'cam-1', label: 'Camera' }];
    }
  },
}));

describe('BarcodeScannerButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn() },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('abre y cierra el modal sin errores de DOM cuando html5-qrcode muta el contenedor', async () => {
    render(<BarcodeScannerButton onCodeDetected={vi.fn()} />);

    const openBtn = screen.getByRole('button', {
      name: /escanear código de barras/i,
    });
    fireEvent.click(openBtn);

    const dialog = screen.getByRole('dialog', {
      name: /escáner de código de barras/i,
    });
    expect(dialog).toBeTruthy();

    await waitFor(() => {
      expect(mockStart).toHaveBeenCalledTimes(1);
    });

    const closeBtn = screen.getByRole('button', { name: /cerrar escáner/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(mockStop).toHaveBeenCalled();
    });
  });
});
