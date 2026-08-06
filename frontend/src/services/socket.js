import { io } from 'socket.io-client';

// Connect to deployed Railway backend (or use VITE_API_URL if configured)
const SOCKET_URL = import.meta.env.VITE_API_URL 
  ? import.meta.env.VITE_API_URL.replace('/api/v1', '') 
  : 'https://grocery-pos-backend-production.up.railway.app';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect() {
    if (!this.socket) {
      console.log(`🔌 [SocketService] Connecting to POS backend at ${SOCKET_URL}...`);
      this.socket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect', () => {
        this.isConnected = true;
        console.log(`📡 [SocketService] Connected! Socket ID: ${this.socket.id}`);
      });

      this.socket.on('disconnect', () => {
        this.isConnected = false;
        console.log('❌ [SocketService] Disconnected from server.');
      });
    }
    return this.socket;
  }

  joinRoom(roomId, onJoinedCallback) {
    const s = this.connect();
    s.emit('join-room', roomId);
    if (onJoinedCallback) {
      s.once('room-joined', onJoinedCallback);
    }
  }

  emitBarcode(roomId, barcode) {
    if (!this.socket || !roomId || !barcode) return;
    this.socket.emit('barcode-scanned', { roomId, barcode: barcode.trim(), timestamp: Date.now() });
  }

  onProductScanned(callback) {
    const s = this.connect();
    // Remove previous listeners to prevent duplicates
    s.off('product-scanned');
    s.on('product-scanned', callback);
  }

  onCompanionConnected(callback) {
    const s = this.connect();
    s.off('companion-connected');
    s.on('companion-connected', callback);
  }

  onStockUpdated(callback) {
    const s = this.connect();
    s.off('STOCK_UPDATED');
    s.on('STOCK_UPDATED', callback);
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }
}

export const socketService = new SocketService();
export default socketService;
