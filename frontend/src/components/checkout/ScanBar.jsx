import React, { useState, useEffect, useRef } from 'react';
import { useCartStore } from '../../store/useCartStore';
import { useCatalogStore } from '../../store/useCatalogStore';
import { apiGetProductByBarcode, apiGetProductByPlu } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { socketService } from '../../services/socket';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from 'react-qr-code';
import { Search, Barcode, Scale, Camera, Smartphone, X, Wifi, CheckCircle2, RefreshCw, AlertTriangle } from 'lucide-react';

export function ScanBar({ onSelectProduct }) {
  const { search, setSearch } = useCartStore();
  const { products, addProduct } = useCatalogStore();
  const { error, success, info } = useToast();

  // Option 2: Native Web Camera Barcode Scanner Modal State
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const nativeScannerRef = useRef(null);
  const lastProcessedCodeRef = useRef({ code: null, time: 0, unmatched: false });

  // Option 3: Socket.io Mobile Companion Pairing Modal State
  const [showPairingModal, setShowPairingModal] = useState(false);
  const [pairingRoomId] = useState(() => 'SCAN-' + Math.floor(1000 + Math.random() * 9000));
  const [companionStatus, setCompanionStatus] = useState('waiting'); // waiting, online
  const [lastScannedCode, setLastScannedCode] = useState(null);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('250');

  // Unified Handler when barcode arrives (via keyboard enter, native camera, or mobile socket companion)
  const handleIncomingBarcode = async (rawCode) => {
    if (!rawCode) return;
    const term = rawCode.trim().toLowerCase();
    const now = Date.now();

    // Prevent toast spam from continuous camera frames: ignore duplicate scans within 3 seconds,
    // or indefinitely if currently waiting on an unmatched item action banner
    if (
      lastProcessedCodeRef.current.code === term &&
      (now - lastProcessedCodeRef.current.time < 3000 || lastProcessedCodeRef.current.unmatched)
    ) {
      return;
    }
    lastProcessedCodeRef.current = { code: term, time: now, unmatched: false };

    // 1. Search exact match in local catalog cache for instant speed (dynamically retrieve freshest state to prevent closures)
    const liveProducts = useCatalogStore.getState().products || products;
    let match = liveProducts.find(
      (p) => p.sku.toLowerCase() === term || (p.barcode && p.barcode.toLowerCase() === term)
    );

    // 2. Fallback: Query live SQLite backend via API if local cache misses
    if (!match) {
      try {
        if (term.startsWith('plu-')) {
          match = await apiGetProductByPlu(term.replace('plu-', ''));
        } else {
          match = await apiGetProductByBarcode(term);
        }
      } catch (err) {
        console.warn('Backend API barcode search failed:', err.message);
      }
    }

    if (match) {
      onSelectProduct(match);
      success(`⚡ Scanned & Added: ${match.name} (Rs. ${match.price})`);
      setLastScannedCode({ match: true, name: match.name, code: rawCode, time: new Date().toLocaleTimeString() });
      lastProcessedCodeRef.current.unmatched = false;
      // Keep viewfinder open so cashier can rapidly continue scanning items
    } else {
      error(`❌ No catalog item matched barcode or SKU: "${rawCode}"`);
      setLastScannedCode({ match: false, name: `Unregistered Product (Code: ${rawCode})`, code: rawCode, time: new Date().toLocaleTimeString() });
      setCustomName(`Scanned Item (${rawCode})`);
      setCustomPrice('250');
      lastProcessedCodeRef.current.unmatched = true;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && search.trim() !== '') {
      handleIncomingBarcode(search);
      setSearch('');
    }
  };

  const testQuickScan = async (sku) => {
    let p = products.find((item) => item.sku === sku);
    if (!p) {
      try {
        if (sku.startsWith('PLU-')) {
          p = await apiGetProductByPlu(sku.replace('PLU-', ''));
        } else {
          p = await apiGetProductByBarcode(sku);
        }
      } catch (err) {
        console.warn('API Quick Scan failed:', err.message);
      }
    }

    if (p) {
      onSelectProduct(p);
      success(`⚡ Quick Scanned: ${p.name} (${p.sku})`);
      if (showCameraModal) {
        setShowCameraModal(false);
      }
    } else {
      error(`❌ Quick Scan failed for: "${sku}"`);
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
      setLastScannedCode(null);
      if (lastProcessedCodeRef.current) {
        lastProcessedCodeRef.current = { code: null, time: 0, unmatched: false };
      }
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
      if (nativeScannerRef.current) {
        try {
          if (nativeScannerRef.current.isScanning) {
            nativeScannerRef.current
              .stop()
              .then(() => setCameraActive(false))
              .catch((e) => console.warn('Error stopping camera:', e));
          } else {
            setCameraActive(false);
          }
        } catch (err) {
          console.warn('Error checking scanning status:', err);
          setCameraActive(false);
        }
      }
    }
  }, [showCameraModal]);

  // Dynamically build mobile companion URL using current LAN Host IP
  const mobileCompanionUrl = `${window.location.protocol}//${window.location.host}/mobile-scanner/${pairingRoomId}`;

  const renderScanDiagnosticBanner = (inModal = false) => {
    if (!lastScannedCode) return null;
    if (!inModal && lastScannedCode.match) return null; // Outside modal, only display unregistered items needing registration

    return (
      <div style={{
        marginTop: inModal ? 14 : 10,
        marginBottom: inModal ? 0 : 10,
        padding: '14px 16px',
        width: '100%',
        boxSizing: 'border-box',
        background: lastScannedCode.match ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
        border: `1.5px solid ${lastScannedCode.match ? '#10B981' : '#F59E0B'}`,
        borderRadius: 16,
        display: 'flex',
        flexDirection: lastScannedCode.match ? 'row' : 'column',
        alignItems: lastScannedCode.match ? 'center' : 'stretch',
        justifyContent: 'space-between',
        gap: 12,
        boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 900, color: lastScannedCode.match ? '#10B981' : '#F59E0B' }}>
              {lastScannedCode.match ? '✅ Barcode Recognized & Added to Cart!' : '⚠️ Barcode Not Found - Quick Register'}
            </div>
            <div style={{ fontSize: 12.5, color: inModal ? '#F8FAFC' : '#475569', fontWeight: 700, marginTop: 2 }}>
              {lastScannedCode.match ? lastScannedCode.name : `Scanned Barcode: ${lastScannedCode.code}`}
            </div>
          </div>
          {!lastScannedCode.match && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, background: 'rgba(245, 158, 11, 0.2)', color: '#D97706', padding: '4px 10px', borderRadius: 99, fontWeight: 800 }}>
                New Item
              </span>
              {!inModal && (
                <button
                  type="button"
                  onClick={() => {
                    setLastScannedCode(null);
                    if (lastProcessedCodeRef.current) lastProcessedCodeRef.current.unmatched = false;
                  }}
                  style={{ background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer', padding: 4 }}
                >
                  <X size={18} />
                </button>
              )}
            </div>
          )}
        </div>

        {!lastScannedCode.match && (
          <div style={{
            marginTop: 4, paddingTop: 12, borderTop: '1px dashed rgba(245, 158, 11, 0.3)',
            display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end'
          }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#D97706', marginBottom: 4, textTransform: 'uppercase' }}>
                Product Name
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Enter item name..."
                style={{
                  width: '100%', height: 38, padding: '0 12px',
                  background: inModal ? '#020617' : '#FFFFFF',
                  border: `1.5px solid ${inModal ? '#334155' : '#CBD5E1'}`,
                  borderRadius: 10, color: inModal ? '#F8FAFC' : '#0F172A',
                  fontSize: 13, fontWeight: 600, outline: 'none', boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ flex: '0 0 120px' }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#D97706', marginBottom: 4, textTransform: 'uppercase' }}>
                Price (Rs.)
              </label>
              <input
                type="number"
                min="0"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="Price"
                style={{
                  width: '100%', height: 38, padding: '0 10px',
                  background: inModal ? '#020617' : '#FFFFFF',
                  border: `1.5px solid ${inModal ? '#334155' : '#CBD5E1'}`,
                  borderRadius: 10, color: '#10B981',
                  fontSize: 13.5, fontWeight: 800, outline: 'none', boxSizing: 'border-box'
                }}
              />
            </div>

            <button
              type="button"
              onClick={async () => {
                const numericPrice = Number(customPrice) || 0;
                const finalName = customName.trim() || `Scanned Item (${lastScannedCode.code})`;
                const customItem = {
                  sku: `SCAN-${lastScannedCode.code.slice(-6)}`,
                  barcode: lastScannedCode.code,
                  name: finalName,
                  price: numericPrice,
                  dept: 'nonfood',
                  kind: 'std',
                  tax: 'standard',
                  stock: 100,
                  icon: '📦',
                };
                if (addProduct) {
                  await addProduct(customItem);
                }
                onSelectProduct(customItem);
                success(`Registered "${finalName}" at Rs. ${numericPrice} & added to Cart!`);
                
                if (inModal) {
                  setLastScannedCode({
                    match: true,
                    name: `${finalName} (Rs. ${numericPrice})`,
                    code: lastScannedCode.code,
                    time: new Date().toLocaleTimeString()
                  });
                } else {
                  setLastScannedCode(null);
                }
                if (lastProcessedCodeRef.current) {
                  lastProcessedCodeRef.current = { code: null, time: 0, unmatched: false };
                }
              }}
              style={{
                height: 38, padding: '0 18px', background: '#10B981', color: '#FFFFFF', border: 'none',
                borderRadius: 10, fontSize: 13, fontWeight: 800, cursor: 'pointer', flexShrink: 0,
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)', transition: '0.15s'
              }}
            >
              ✓ Save & Add to Cart
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
    <div className="scanbar-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, width: '100%', flexShrink: 0 }}>
      {/* WIDE ROUNDED SEARCH BAR */}
      <div className="header-search-box" style={{ flex: 1, height: 52, background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 18, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 4px 18px rgba(15,23,42,0.02)', boxSizing: 'border-box' }}>
        <Search size={20} style={{ color: '#94A3B8', flexShrink: 0 }} />
        <input
          type="text"
          style={{ border: 'none', background: 'transparent', width: '100%', fontSize: 15, fontWeight: 600, color: '#0F172A', outline: 'none' }}
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>

      {/* QUICK SIMULATED SCAN / WEIGH PILLES IN RED & GOLD */}
      <div className="scanbar-buttons" style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        {/* PRIMARY SCAN BARCODE BUTTON (OPENS CAMERA SCANNER MODAL) */}
        <button
          type="button"
          onClick={() => setShowCameraModal(true)}
          style={{
            height: 52, padding: '0 20px', borderRadius: 18, background: 'var(--af-red)', color: '#FFFFFF', border: 'none',
            fontSize: 14, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 9, cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(200, 16, 46, 0.28)', transition: '0.15s', boxSizing: 'border-box'
          }}
          title="Open laptop/tablet device camera to scan physical packaging barcodes (Option 2)"
          onMouseOver={(e) => e.currentTarget.style.background = 'var(--af-red-dark)'}
          onMouseOut={(e) => e.currentTarget.style.background = 'var(--af-red)'}
        >
          <Barcode size={20} />
          <span className="btn-label-desktop">Scan Barcode</span>
          <span className="btn-label-mobile">Scan</span>
        </button>

        {/* SIMULATED WEIGH PRODUCE BUTTON */}
        <button
          type="button"
          onClick={() => testQuickScan('PLU-4011')}
          style={{
            height: 52, padding: '0 16px', borderRadius: 18, background: '#FFFFFF', color: '#0F172A', border: '1.5px solid #E2E8F0',
            fontSize: 13.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer',
            boxShadow: '0 4px 18px rgba(15,23,42,0.02)', transition: '0.15s', boxSizing: 'border-box'
          }}
          title="Simulate entering weighable produce PLU (Bananas PLU-4011)"
        >
          <Scale size={18} style={{ color: 'var(--af-gold)' }} />
          <span className="btn-label-desktop">Weigh Produce (PLU 4011)</span>
          <span className="btn-label-mobile">Weigh</span>
        </button>
      </div>
    </div>

    {/* INLINE REGISTRATION FORM FOR EXTERNAL BARCODE GUNS / SEARCH BAR */}
    {renderScanDiagnosticBanner(false)}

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

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, paddingRight: 44 }}>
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

            {/* REAL-TIME SCAN DIAGNOSTICS & RESULT BANNER */}
            {renderScanDiagnosticBanner(true)}

            <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ flex: 1, padding: '12px 14px', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: 14, fontSize: 12.5, color: '#38BDF8', display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                <span>Aim your webcam or tablet camera directly at any product barcode. Items auto-populate into your cart!</span>
              </div>

              {/* QUICK SIMULATOR BUTTON INSIDE MODAL */}
              <button
                type="button"
                onClick={() => { testQuickScan('PHARM-PAN-500'); }}
                style={{
                  padding: '12px 16px', background: '#1E293B', color: '#FBBF24', border: '1px solid #334155',
                  borderRadius: 14, fontWeight: 800, fontSize: 12.5, cursor: 'pointer', whiteSpace: 'nowrap',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
                }}
                title="Simulate optical recognition of Panadol Advance barcode if camera is unavailable"
              >
                <span>⚡ Simulate Scan</span>
                <span style={{ fontSize: 10, color: '#94A3B8', fontWeight: 600 }}>Panadol Advance (500mg)</span>
              </button>
            </div>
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

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22, paddingRight: 44 }}>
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
    </>
  );
}
