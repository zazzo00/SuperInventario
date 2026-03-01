import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Camera, X, ScanBarcode } from 'lucide-react';

export default function BarcodeScanner({ open, onClose, onScan }) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState(null);
  const scannerRef = useRef(null);
  const html5QrCodeRef = useRef(null);

  useEffect(() => {
    if (open && !isScanning) {
      startScanner();
    }
    
    return () => {
      stopScanner();
    };
  }, [open]);

  const startScanner = async () => {
    setError(null);
    
    try {
      // Wait for DOM to be ready
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (!scannerRef.current) return;
      
      html5QrCodeRef.current = new Html5Qrcode('barcode-scanner');
      
      const config = {
        fps: 10,
        qrbox: { width: 250, height: 150 },
        aspectRatio: 1.7777778,
        formatsToSupport: [
          0, // QR_CODE
          1, // AZTEC
          2, // CODABAR
          3, // CODE_39
          4, // CODE_93
          5, // CODE_128
          6, // DATA_MATRIX
          7, // MAXICODE
          8, // ITF
          9, // EAN_13
          10, // EAN_8
          11, // PDF_417
          12, // RSS_14
          13, // RSS_EXPANDED
          14, // UPC_A
          15, // UPC_E
          16, // UPC_EAN_EXTENSION
        ]
      };
      
      await html5QrCodeRef.current.start(
        { facingMode: 'environment' },
        config,
        (decodedText, decodedResult) => {
          onScan(decodedText, decodedResult);
          stopScanner();
          onClose();
        },
        (errorMessage) => {
          // Ignore scanning errors (no code found)
        }
      );
      
      setIsScanning(true);
    } catch (err) {
      console.error('Scanner error:', err);
      setError(err.message || 'Errore nell\'avvio della fotocamera');
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (html5QrCodeRef.current && isScanning) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    setIsScanning(false);
  };

  const handleClose = () => {
    stopScanner();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanBarcode className="h-5 w-5" />
            Scansiona Barcode
          </DialogTitle>
          <DialogDescription>
            Inquadra il barcode o QR code del prodotto
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div 
            id="barcode-scanner" 
            ref={scannerRef}
            className="w-full min-h-[250px] bg-muted rounded-lg overflow-hidden"
          />
          
          {error && (
            <div className="p-4 bg-destructive/10 text-destructive rounded-lg text-sm">
              <p className="font-medium">Errore fotocamera</p>
              <p>{error}</p>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-2"
                onClick={startScanner}
              >
                Riprova
              </Button>
            </div>
          )}
          
          <div className="text-center text-sm text-muted-foreground">
            <p>Supporta: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, QR Code</p>
          </div>
          
          <Button variant="outline" onClick={handleClose} className="w-full">
            <X className="mr-2 h-4 w-4" />
            Chiudi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
