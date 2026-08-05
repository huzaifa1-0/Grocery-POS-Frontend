import React, { useState, useEffect, useRef } from 'react';
import { useCartStore } from '../../store/useCartStore';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useToast } from '../../hooks/useToast';
import { socketService } from '../../services/socket';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from 'react-qr-code';
import { Search, Barcode, Scale, Camera, Smartphone, X, Wifi, CheckCircle2, RefreshCw, AlertTriangle, Plus, Package } from 'lucide-react';

export function ScanBar({ onSelectProduct }) {
  const { search, setSearch } = useCartStore();
  const { products, addProduct } = useCatalogStore();
  const { error, success, info } = useToast();

  const [unrecognizedCode, setUnrecognizedCode] = useState(null);
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');

  // Option 2: Native Web Camera Barcode Scanner Modal State
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const nativeScannerRef = useRef(null);

  // Option 3: Socket.io Mobile Companion Pairing Modal State
  const [showPairingModal, setShowPairingModal] = useState(false);
  const [pairingRoomId] = useState(() => 'SCAN-' + Math.floor(1000 + Math.random() * 9000));
  const [companionStatus, setCompanionStatus] = useState('waiting'); // waiting, online
  const [lastScannedCode, setLastScannedCode] = useState(null);

  // Unified Handler when barcode arrives (via keyboard enter, native camera, or mobile socket companion)
  const handleIncomingBarcode = (rawCode) => {
    if (!rawCode) return;
    const term = rawCode.trim().toLowerCase();
    const cleanNumber = term.replace(/^0+/, ''); // strip leading zeroes for flexible UPC-A and EAN-13 matching

    // Access freshest state directly from store to prevent React closure staleness
    const latestProducts = useCatalogStore.getState().products || products;

    // Search match in catalog by SKU or Barcode (exact or zero-normalized)
    const match = latestProducts.find((p) => {
      const pSku = (p.sku || '').toLowerCase();
      const pBar = (p.barcode || '').toLowerCase();
      const pBarClean = pBar.replace(/^0+/, '');
      return (
        pSku === term ||
        pBar === term ||
        (pBarClean && cleanNumber && pBarClean === cleanNumber)
      );
    });

    // Haptic / audio feedback on smartphones
    if (navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(match ? [70, 50, 70] : [200]);
    }

    if (match) {
      onSelectProduct(match);
      success(`⚡ Scanned & Added: ${match.name} (Rs. ${match.price})`);
      setLastScannedCode({ name: match.name, code: rawCode, time: new Date().toLocaleTimeString() });
      setUnrecognizedCode(null);
    } else {
      // Unrecognized real-world barcode: allow instant on-the-fly registration!
      error(`No catalog item found for barcode "${rawCode}". You can quickly register & add it now!`);
      setUnrecognizedCode(rawCode);
    }
  };

  const handleQuickRegister = async () => {
    if (!unrecognizedCode || !newProdName.trim() || !newProdPrice) {
      error('Please enter a valid product name and price to register this item.');
      return;
    }
    const created = await addProduct({
      name: newProdName.trim(),
      price: Number(newProdPrice),
      barcode: unrecognizedCode,
      stock: 100,
      dept: 'fresh',
      tax: 'standard',
    });
    success(`✨ Registered & Added to Cart: ${created.name} (Rs ${created.price})`);
    onSelectProduct(created);
    setLastScannedCode({ name: created.name, code: unrecognizedCode, time: new Date().toLocaleTimeString() });
    setUnrecognizedCode(null);
    setNewProdName('');
    setNewProdPrice('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim() !== '') {
      handleIncomingBarcode(search);
      setSearch('');
    }
  };

  const testQuickScan = (sku) => {
    const p = products.find((item) => item.sku === sku);
    if (p) {
      onSelectProduct(p);
      success(`⚡ Quick Scanned: ${p.name} (${p.sku})`);
    }
  };

  // --- OPTION 3: REAL-TIME SOCKET.IO COMPANION LISTENER ---
  useEffect(() => {
    // We automatically join the pairing room in the background so mobile phones can connect instantly
    socketService.joinRoom(pairingRoomId, () => {
      console.log(`🖥️ [Desktop POS] Active scanner listening room: ${pairingRoomId}`);
    });

    // When cashier connects their mobile phone via QR code
    socketService.onCompanionConnected((data) => {
      console.log('📱 Mobile Scanner connected to terminal!', data);
      setCompanionStatus('online');
      info('📱 Mobile Phone Scanner paired & ready to scan!');
    });

    // When barcode packet arrives from cashier's phone
    socketService.onProductScanned(({ barcode }) => {
      console.log(`📡 Barcode received via Socket.io from phone: ${barcode}`);
      handleIncomingBarcode(barcode);
    });

    return () => {
      // Keep listening unless component unmounts completely
    };
  }, [pairingRoomId, products]);

  // --- OPTION 2: NATIVE CAMERA SCANNER LIFECYCLE ---
  useEffect(() => {
    if (showCameraModal) {
      setCameraError(null);
      setCameraActive(true);
      setTimeout(() => {
        if (!nativeScannerRef.current) {
          nativeScannerRef.current = new Html5Qrcode('desktop-camera-viewfinder');
        }
        nativeScannerRef.current
          .start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 280, height: 160 } },
            (decodedText) => {
              handleIncomingBarcode(decodedText);
              // Optional: auto-pause for half a second after scanning to avoid duplicate scans of same item
            },
            (err) => {
              // Ignore standard inter-frame analysis errors
            }
          )
          .catch((err) => {
            console.warn('Error starting desktop camera:', err);
            setCameraError('Unable to access device camera. Check permissions or ensure no other app is using webcam.');
            setCameraActive(false);
          });
      }, 350);
    } else {
      // Stop webcam when modal closes
      if (nativeScannerRef.current && cameraActive) {
        nativeScannerRef.current
          .stop()
          .then(() => setCameraActive(false))
          .catch((e) => console.warn('Error stopping camera:', e));
      }
    }
  }, [showCameraModal]);

  // Dynamically build mobile companion URL using current LAN Host IP
  const mobileCompanionUrl = `${window.location.protocol}//${window.location.host}/mobile-scanner/${pairingRoomId}`;

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexShrink: 0 }}>
      
      {/* WIDE ROUNDED SEARCH BAR */}
      <div className="header-search-box" style={{ flex: 1, height: 52, background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 18, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 4px 18px rgba(15,23,42,0.02)' }}>
        <Search size={20} style={{ color: '#94A3B8', flexShrink: 0 }} />
        <input
          type="text"
          style={{ border: 'none', background: 'transparent', width: '100%', fontSize: 15, fontWeight: 600, color: '#0F172A', outline: 'none' }}
          placeholder="Search here by product name, PLU code, barcode, or SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>

      {/* ENTERPRISE OPTICAL SCANNER DECK */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        
        {/* PRIMARY SCAN BARCODE BUTTON (OPENS CAMERA SCANNER MODAL) */}
        <button
          type="button"
          onClick={() => setShowCameraModal(true)}
          style={{
            height: 52, padding: '0 20px', borderRadius: 18, background: 'var(--af-red)', color: '#FFFFFF', border: 'none',
            fontSize: 14, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 9, cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(200, 16, 46, 0.28)', transition: '0.15s'
          }}
          title="Open laptop/tablet device camera to scan physical packaging barcodes (Option 2)"
          onMouseOver={(e) => e.currentTarget.style.background = 'var(--af-red-dark)'}
          onMouseOut={(e) => e.currentTarget.style.background = 'var(--af-red)'}
        >
          <Barcode size={20} />
          <span>Scan Barcode</span>
        </button>

        {/* OPTION 3 BUTTON: MOBILE COMPANION PAIRING */}
        <button
          type="button"
          onClick={() => setShowPairingModal(true)}
          style={{
            height: 52, padding: '0 18px', borderRadius: 18, background: companionStatus === 'online' ? '#059669' : '#2563EB', color: '#FFFFFF', border: 'none',
            fontSize: 13.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer',
            boxShadow: `0 4px 16px ${companionStatus === 'online' ? 'rgba(5, 150, 105, 0.3)' : 'rgba(37, 99, 235, 0.3)'}`, transition: '0.15s'
          }}
          title="Pair smartphone camera scanner via Socket.io QR Code (Option 3)"
        >
          <Smartphone size={18} />
          <span>{companionStatus === 'online' ? '🟢 Mobile Paired' : '📱 Pair Phone Scanner'}</span>
        </button>

        {/* SIMULATED WEIGH PRODUCE BUTTON */}
        <button
          type="button"
          onClick={() => testQuickScan('PLU-4011')}
          style={{
            height: 52, padding: '0 16px', borderRadius: 18, background: '#FFFFFF', color: '#0F172A', border: '1.5px solid #E2E8F0',
            fontSize: 13.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer',
            boxShadow: '0 4px 18px rgba(15,23,42,0.02)', transition: '0.15s'
          }}
          title="Simulate entering weighable produce PLU (Bananas PLU-4011)"
        >
          <Scale size={18} style={{ color: 'var(--af-gold)' }} />
          <span>Weigh (PLU 4011)</span>
        </button>
      </div>

      {/* --- MODAL 1: OPTION 2 NATIVE CAMERA SCANNER --- */}
      {showCameraModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 99999, backgroundColor: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24
        }}>
          <div style={{
            background: '#0F172A', border: '2px solid #3B82F6', borderRadius: 24, width: '100%', maxWidth: 520,
            padding: '24px', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.7)', color: '#FFFFFF'
          }}>
            <button
              type="button"
              onClick={() => setShowCameraModal(false)}
              style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%', width: 36, height: 36, color: '#FFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <div style={{ padding: 10, borderRadius: 14, background: '#2563EB', color: '#FFF' }}>
                <Camera size={26} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#F8FAFC' }}>Native Web Camera Scanner</h3>
                <span style={{ fontSize: 12.5, color: '#94A3B8', fontWeight: 600 }}>Option 2: Direct Optical Package Recognition</span>
              </div>
            </div>

            {/* VIEWFINDER BOX */}
            <div style={{ background: '#020617', borderRadius: 16, padding: 12, border: '1px dashed #334155', minHeight: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div id="desktop-camera-viewfinder" style={{ width: '100%', borderRadius: 12, overflow: 'hidden' }} />

              {cameraError && (
                <div style={{ padding: 16, textAlign: 'center', color: '#FCA5A5', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={32} style={{ color: '#EF4444' }} />
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5 }}>{cameraError}</p>
                  <button type="button" onClick={() => setShowCameraModal(false)} style={{ marginTop: 8, padding: '8px 18px', background: '#334155', color: '#FFF', border: 'none', borderRadius: 99, fontWeight: 700, cursor: 'pointer' }}>
                    Close Viewfinder
                  </button>
                </div>
              )}
            </div>

            {unrecognizedCode ? (
              <div style={{ marginTop: 16, padding: '16px', background: '#1E293B', border: '1.5px solid var(--af-gold, #F59E0B)', borderRadius: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#FBBF24', fontWeight: 900, fontSize: 14 }}>
                    <Package size={20} />
                    <span>New Barcode Detected: {unrecognizedCode}</span>
                  </div>
                  <button type="button" onClick={() => setUnrecognizedCode(null)} style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
                    Cancel
                  </button>
                </div>
                <div style={{ fontSize: 12.5, color: '#CBD5E1', marginBottom: 12 }}>
                  This scanned barcode isn't in your inventory yet. Enter a Name and Price to instantly register it & add to cart!
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <input
                    type="text"
                    placeholder="Item Name (e.g. Nestle Water 500ml)"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    style={{ flex: 2, padding: '10px 14px', borderRadius: 10, background: '#020617', border: '1px solid #475569', color: '#FFF', fontSize: 13, outline: 'none' }}
                  />
                  <input
                    type="number"
                    placeholder="Price (Rs)"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    style={{ flex: 1, padding: '10px 14px', borderRadius: 10, background: '#020617', border: '1px solid #475569', color: '#FFF', fontSize: 13, outline: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={handleQuickRegister}
                    style={{ padding: '10px 18px', background: '#10B981', color: '#FFF', border: 'none', borderRadius: 10, fontWeight: 800, fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
                  >
                    <Plus size={16} />
                    <span>Add & Scan</span>
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 16, padding: '12px 16px', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: 14, fontSize: 13, color: '#38BDF8', display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                <span>Aim your mobile camera or webcam directly at any product barcode. Recognized items instantly populate into your cart!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL 2: OPTION 3 MOBILE COMPANION SOCKET.IO PAIRING --- */}
      {showPairingModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 99999, backgroundColor: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24
        }}>
          <div style={{
            background: '#0F172A', border: '2px solid #2563EB', borderRadius: 26, width: '100%', maxWidth: 540,
            padding: '28px', position: 'relative', boxShadow: '0 25px 60px -15px rgba(0,0,0,0.7)', color: '#FFFFFF'
          }}>
            <button
              type="button"
              onClick={() => setShowPairingModal(false)}
              style={{ position: 'absolute', top: 22, right: 22, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%', width: 38, height: 38, color: '#FFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
              <div style={{ padding: 12, borderRadius: 16, background: '#2563EB', color: '#FFF', boxShadow: '0 4px 14px rgba(37,99,235,0.4)' }}>
                <Smartphone size={30} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: '#F8FAFC' }}>Mobile Phone Scanner Companion</h3>
                <span style={{ fontSize: 13, color: '#94A3B8', fontWeight: 600 }}>Option 3: Real-Time Socket.io Wireless Scanning Gun</span>
              </div>
            </div>

            {/* STATUS BADGE */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderRadius: 14, marginBottom: 22,
              background: companionStatus === 'online' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
              border: `1.5px solid ${companionStatus === 'online' ? '#10B981' : '#F59E0B'}`,
              color: companionStatus === 'online' ? '#34D399' : '#FBBF24', fontWeight: 800, fontSize: 14
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Wifi size={20} />
                <span>{companionStatus === 'online' ? '🟢 Mobile Phone Paired & Ready!' : '🟡 Waiting for cashier phone connection...'}</span>
              </div>
              <span style={{ fontSize: 12, background: 'rgba(0,0,0,0.3)', padding: '4px 10px', borderRadius: 99, fontFamily: 'monospace' }}>
                Room: {pairingRoomId}
              </span>
            </div>

            {/* QR CODE DISPLAY BOX */}
            <div style={{ background: '#FFFFFF', padding: '24px', borderRadius: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', margin: '0 auto', maxWidth: 320 }}>
              <QRCode value={mobileCompanionUrl} size={210} level="H" />
              <div style={{ marginTop: 16, color: '#0F172A', fontWeight: 900, fontSize: 13.5, textAlign: 'center' }}>
                Scan with smartphone camera
              </div>
            </div>

            {/* DIRECT LINK INSTRUCTIONS */}
            <div style={{ marginTop: 22, padding: '14px', background: '#1E293B', borderRadius: 14, border: '1px solid #334155' }}>
              <div style={{ fontSize: 12, color: '#94A3B8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Or access directly on local Wi-Fi browser:
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: 13, color: '#38BDF8', wordBreak: 'break-all', fontWeight: 800, background: '#020617', padding: '10px 14px', borderRadius: 10, border: '1px solid #1E293B' }}>
                {mobileCompanionUrl}
              </div>
            </div>

            {/* LAST SCANNED ITEM BANNER */}
            {lastScannedCode && (
              <div style={{ marginTop: 18, padding: '12px 16px', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10B981', borderRadius: 14, color: '#34D399', fontSize: 13.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>⚡ Last Beamed: {lastScannedCode.name}</span>
                <span style={{ fontSize: 12 }}>{lastScannedCode.time}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24, paddingTop: 18, borderTop: '1px solid #334155' }}>
              <button
                type="button"
                onClick={() => setShowPairingModal(false)}
                style={{ padding: '10px 24px', background: '#2563EB', color: '#FFF', border: 'none', borderRadius: 99, fontWeight: 800, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.4)' }}
              >
                Keep Active in Background & Continue Checkout
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
