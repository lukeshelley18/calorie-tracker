"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface BarcodeScannerProps {
  onResult: (barcode: string) => void;
  onClose: () => void;
}

export function BarcodeScanner({ onResult, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manualBarcode, setManualBarcode] = useState("");

  useEffect(() => {
    let codeReader: import("@zxing/browser").BrowserMultiFormatReader | null = null;
    let stopped = false;

    const startScanner = async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        codeReader = new BrowserMultiFormatReader();
        setScanning(true);

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });

        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();

          codeReader.decodeFromVideoElement(videoRef.current, (result, err) => {
            if (result && !stopped) {
              stopped = true;
              onResult(result.getText());
            }
          });
        }
      } catch (err) {
        if (stopped) return;
        const msg = err instanceof Error ? err.message : "Camera access denied";
        setError(msg.includes("Permission") || msg.includes("NotAllowed")
          ? "Camera permission denied. Please allow camera access or enter the barcode manually."
          : "Could not start camera: " + msg
        );
      }
    };

    startScanner();

    return () => {
      stopped = true;
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [onResult]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualBarcode.trim()) {
      onResult(manualBarcode.trim());
    }
  };

  return (
    <Card className="border-2 border-gray-200 dark:border-gray-700">
      <CardContent className="py-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 dark:text-white">Barcode Scanner</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error ? (
          <div className="space-y-4">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Camera viewfinder */}
            <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
              />
              {scanning && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-2/3 h-1/3 border-2 border-green-400 rounded-lg">
                    <div className="w-full h-0.5 bg-green-400 animate-bounce mt-1/2" />
                  </div>
                </div>
              )}
              {!scanning && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
            <p className="text-xs text-center text-gray-500 dark:text-gray-400">
              Point your camera at a product barcode
            </p>
          </div>
        )}

        {/* Manual barcode entry fallback */}
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Or enter barcode manually:</p>
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              placeholder="e.g. 0123456789012"
              className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-green-500"
            />
            <Button type="submit" size="sm" disabled={!manualBarcode.trim()}>
              Lookup
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
