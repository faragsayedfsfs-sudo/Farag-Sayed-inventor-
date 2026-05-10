import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner, Html5QrcodeScanType } from "html5-qrcode";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription
} from "./ui/dialog";
import { Button } from "./ui/button";
import { X, Camera, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface QRScannerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (decodedText: string) => void;
}

export function QRScannerDialog({ isOpen, onClose, onScan }: QRScannerDialogProps) {
  const [hasCamera, setHasCamera] = useState(true);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Small delay to ensure the DOM element exists
      const timer = setTimeout(() => {
        try {
          const scanner = new Html5QrcodeScanner(
            "reader",
            { 
              fps: 10, 
              qrbox: { width: 250, height: 250 },
              rememberLastUsedCamera: true,
              supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA]
            },
            /* verbose= */ false
          );

          scanner.render(
            (decodedText) => {
              scanner.clear().then(() => {
                onScan(decodedText);
              }).catch(err => {
                console.error("Failed to clear scanner", err);
                onScan(decodedText);
              });
            },
            (errorMessage) => {
              // Ignore standard errors like "QR code not found"
            }
          );
          scannerRef.current = scanner;
        } catch (error) {
          console.error("Scanner init error", error);
          setHasCamera(false);
          toast.error("Could not start camera. Please check permissions.");
        }
      }, 300);

      return () => {
        clearTimeout(timer);
        if (scannerRef.current) {
          scannerRef.current.clear().catch(err => console.error("Failed to clear scanner on unmount", err));
        }
      };
    }
  }, [isOpen, onScan]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-slate-900 border-indigo-500/50">
        <div className="relative">
          <div className="p-6 text-center border-b border-white/10">
            <DialogTitle className="text-white uppercase tracking-[0.2em] font-black text-sm">
              Biometric QR Scan
            </DialogTitle>
            <DialogDescription className="text-indigo-300/60 text-[10px] uppercase font-bold mt-1">
              Position item code within scanning area
            </DialogDescription>
          </div>

          <div className="aspect-square w-full relative bg-black">
            {!hasCamera ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-8 text-center gap-4">
                <Camera className="w-12 h-12 opacity-20" />
                <p className="text-sm font-medium">Camera access denied or unavailable. Please enable permissions in your browser settings.</p>
                <Button variant="outline" onClick={() => window.location.reload()} className="border-slate-700 text-slate-300">
                  <RefreshCw className="w-4 h-4 mr-2" /> Retry System
                </Button>
              </div>
            ) : (
              <div id="reader" className="w-full h-full"></div>
            )}
            
            {/* HUD Overlay */}
            <div className="absolute inset-0 pointer-events-none border-[40px] border-black/40">
               <div className="w-full h-full border-2 border-indigo-500/50 relative">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-indigo-500"></div>
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-indigo-500"></div>
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-indigo-500"></div>
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-indigo-500"></div>
                  
                  {/* Scanning Animation Line */}
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.5)] animate-scan-line"></div>
               </div>
            </div>
          </div>

          <div className="p-6 bg-slate-900">
            <Button 
              variant="ghost" 
              onClick={onClose} 
              className="w-full text-indigo-300/60 hover:text-indigo-300 hover:bg-white/5 font-bold uppercase tracking-widest text-[10px]"
            >
              Cancel Scan
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
