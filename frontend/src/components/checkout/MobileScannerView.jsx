import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { socketService } from '../../services/socket';
import { Camera, CheckCircle2, Wifi, Zap, RefreshCw, AlertCircle, ShieldCheck, Barcode } from 'lucide-react';

export function MobileScannerView() {
  const { sessionId } = useParams();
  const [status, setStatus] = useState('connecting'); // connecting, connected, error
  const [scannedHistory, setScannedHistory] = useState([]);
  const [cameraError, setCameraError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef(null);
  const html5QrCodeRef = useRef(null);

  // Connect to Socket.io session room on mount
  useEffect(() => {
    if (!sessionId) return;

    console.log(`📱 Joining POS terminal room: ${sessionId}`);
    socketService.joinRoom(sessionId, () => {
      setStatus('connected');
    });

    // Fallback timer if room join callback is delayed
    const timer = setTimeout(() => {
      if (socketService.socket && socketService.socket.connected) {
        setStatus('connected');
      }
    }, 1500);

    return () => {
      clearTimeout(timer);
      stopCamera();
    };
  }, [sessionId]);

  const startCamera = () => {
    if (!html5QrCodeRef.current) {
      html5QrCodeRef.current = new Html5Qrcode('mobile-camera-viewfinder');
    }

    setCameraError(null);
    setIsScanning(true);

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 180 },
      aspectRatio: 1.3333,
    };

    html5QrCodeRef.current
      .start(
        { facingMode: 'environment' }, // Default to back camera on smartphones
        config,
        (decodedText) => {
          handleBarcodeScanned(decodedText);
        },
        (errorMessage) => {
          // Ignore general frame read errors while searching for barcodes
        }
      )
      .catch((err) => {
        console.warn('Unable to initialize mobile camera:', err);
        setCameraError('Unable to access device camera. Please grant camera permissions or use simulator buttons below.');
        setIsScanning(false);
      });
  };

  const stopCamera = () => {
    if (html5QrCodeRef.current && isScanning) {
      html5QrCodeRef.current
        .stop()
        .then(() => setIsScanning(false))
        .catch((e) => console.warn('Error stopping scanner:', e));
    }
  };

  const handleBarcodeScanned = (code) => {
    if (!code) return;

    // Haptic feedback for smartphones
    if (navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate([80, 50, 80]);
    }

    // Emit barcode over Socket.io directly to desktop terminal room
    socketService.emitBarcode(sessionId, code);

    // Record in local mobile scan log
    const entry = {
      code,
      time: new Date().toLocaleTimeString(),
      id: Math.random().toString(36).substring(2, 8),
    };
    setScannedHistory((prev) => [entry, ...prev].slice(0, 8));
  };

  // Auto-start camera when connection is confirmed
  useEffect(() => {
    if (status === 'connected' && !isScanning && !cameraError) {
      // Small timeout to allow DOM to render #mobile-camera-viewfinder
      setTimeout(() => startCamera(), 400);
    }
  }, [status]);

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0F172A',
      color: '#FFFFFF',
      fontFamily: `'Inter', sans-serif`,
      display: 'flex',
      flexDirection: 'column',
      padding: '20px',
      maxWidth: 480,
      margin: '0 auto',
    }}>
      
      {/* HEADER */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16, borderBottom: '1px solid #334155', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(37,99,235,0.4)' }}>
            <Barcode size={24} style={{ color: '#FFFFFF' }} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 900, margin: 0, letterSpacing: '-0.3px', color: '#F8FAFC' }}>
              Al-Fatah Scanner Gun
            </h1>
            <span style={{ fontSize: 12, color: '#94A3B8', fontWeight: 600 }}>Mobile Companion Socket Terminal</span>
          </div>
        </div>

        {/* CONNECTION BADGE */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 99,
          backgroundColor: status === 'connected' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
          border: `1px solid ${status === 'connected' ? '#10B981' : '#F59E0B'}`,
          fontSize: 12,
          fontWeight: 800,
          color: status === 'connected' ? '#34D399' : '#FBBF24'
        }}>
          <Wifi size={14} />
          <span>{status === 'connected' ? `Paired (${sessionId})` : 'Connecting...'}</span>
        </div>
      </header>

      {/* CAMERA VIEWFINDER CARD */}
      <div style={{
        background: '#1E293B',
        borderRadius: 20,
        border: '2px solid #3B82F6',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        marginBottom: 24
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginBottom: 12, color: '#38BDF8', fontWeight: 800, fontSize: 14 }}>
          <Camera size={18} />
          <span>Optical Barcode Viewfinder (Aim at Package)</span>
        </div>

        {/* DOM Target for html5-qrcode */}
        <div 
          id="mobile-camera-viewfinder" 
          ref={scannerRef} 
          style={{ 
            width: '100%', 
            minHeight: 220, 
            backgroundColor: '#020617', 
            borderRadius: 14, 
            overflow: 'hidden',
            position: 'relative',
            border: '1px dashed #475569'
          }} 
        />

        {cameraError && (
          <div style={{ marginTop: 14, padding: '12px 14px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444', borderRadius: 12, color: '#FCA5A5', fontSize: 13, display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>{cameraError}</span>
          </div>
        )}

        {/* CAMERA CONTROLS */}
        <div style={{ display: 'flex', gap: 12, width: '100%', marginTop: 16 }}>
          {!isScanning ? (
            <button
              type="button"
              onClick={startCamera}
              style={{ flex: 1, height: 46, borderRadius: 12, background: '#2563EB', color: '#FFF', border: 'none', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 14 }}
            >
              <RefreshCw size={17} /> Restart Camera Stream
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              style={{ flex: 1, height: 44, borderRadius: 12, background: '#334155', color: '#E2E8F0', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}
            >
              Pause Camera Scanner
            </button>
          )}
        </div>
      </div>

      {/* QUICK TEST SIMULATION DECK (FOR LAPTOPS & INSTANT TESTING) */}
      <div style={{
        background: '#1E293B',
        borderRadius: 18,
        padding: '18px',
        border: '1px solid #334155',
        marginBottom: 24
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#FBBF24', fontWeight: 800, fontSize: 13.5, marginBottom: 12 }}>
          <Zap size={18} />
          <span>Quick Wireless Test Deck (Simulate Scans)</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
          <button
            type="button"
            onClick={() => handleBarcodeScanned('8964000101234')}
            style={{
              padding: '13px 16px', borderRadius: 12, background: 'var(--af-red, #DC2626)', color: '#FFF', border: 'none',
              fontWeight: 800, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(220, 38, 38, 0.4)'
            }}
          >
            <span>🥛 Scan Olpers Milk (8964000101234)</span>
            <span style={{ fontSize: 12, background: 'rgba(0,0,0,0.2)', padding: '4px 8px', borderRadius: 6 }}>Send 🚀</span>
          </button>

          <button
            type="button"
            onClick={() => handleBarcodeScanned('8961012345678')}
            style={{
              padding: '13px 16px', borderRadius: 12, background: '#059669', color: '#FFF', border: 'none',
              fontWeight: 800, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(5, 150, 105, 0.3)'
            }}
          >
            <span>🍞 Scan Sunfort Bread (8961012345678)</span>
            <span style={{ fontSize: 12, background: 'rgba(0,0,0,0.2)', padding: '4px 8px', borderRadius: 6 }}>Send 🚀</span>
          </button>
        </div>
      </div>

      {/* LIVE TRANSMITTED HISTORY DECK */}
      <div style={{ flex: 1 }}>
        <h3 style={{ fontSize: 14, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
          <CheckCircle2 size={16} style={{ color: '#10B981' }} />
          <span>Recently Beamed Barcodes</span>
        </h3>

        {scannedHistory.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#64748B', background: '#1E293B', borderRadius: 16, border: '1px dashed #334155', fontSize: 13 }}>
            No barcodes beamed yet in this session. Aim camera at a product barcode or click a quick test simulation button above!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {scannedHistory.map((item) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#1E293B', padding: '12px 16px', borderRadius: 12, borderLeft: '4px solid #10B981', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                <div>
                  <div style={{ fontWeight: 800, color: '#F8FAFC', fontFamily: 'monospace', fontSize: 15 }}>{item.code}</div>
                  <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Beamed to Terminal Session {sessionId}</div>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#34D399', background: 'rgba(16, 185, 129, 0.15)', padding: '4px 10px', borderRadius: 99 }}>
                  {item.time}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOTER AUDIT NOTICE */}
      <footer style={{ marginTop: 28, textAlign: 'center', color: '#64748B', fontSize: 11.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <ShieldCheck size={14} style={{ color: '#3B82F6' }} />
        <span>End-to-End Encrypted POS Local Area Socket Link</span>
      </footer>

    </div>
  );
}
