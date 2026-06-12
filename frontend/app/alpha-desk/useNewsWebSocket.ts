/**
 * WebSocket Hook for iNEWS Real-Time Data
 * Connects to /ws/news and receives live price/orderbook/arbitrage updates for ALL 50 coins
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { COIN_CONFIG } from './config/coinConfig';

function getWebSocketUrl(): string {
  if (typeof window === 'undefined') {
    return 'ws://localhost:8000/ws/news';
  }
  
  const hostname = window.location.hostname;
  const isSecure = window.location.protocol === 'https:';
  const wsProtocol = isSecure ? 'wss:' : 'ws:';
  
  // Check for explicit WS URL override
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL;
  }
  
  // Check for API URL and derive WS URL from it
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl && apiUrl.includes('://')) {
    // Production mode with separate API domain
    // Convert https://api.interchained.org -> wss://api.interchained.org/ws/news
    const wsUrl = apiUrl
      .replace('https://', 'wss://')
      .replace('http://', 'ws://');
    return `${wsUrl}/ws/news`;
  }
  
  // Replit dev environment - backend runs on 8000
  const isReplit = hostname.includes('replit.dev') || hostname.includes('replit.app');
  if (isReplit) {
    return `${wsProtocol}//${hostname}:8000/ws/news`;
  }
  
  // Local development
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'ws://localhost:8000/ws/news';
  }
  
  // Default: same host with /ws/news path (for reverse proxy setups)
  return `${wsProtocol}//${hostname}/ws/news`;
}

interface TickerData {
  vwap: number;
  total_volume: number;
  exchanges_count: number;
  price_range: {
    lowest: number;
    highest: number;
  };
  timestamp: string;
  change_24h?: number;
  high_24h?: number;
  low_24h?: number;
  volume_24h?: number;
  source_count?: number;
}

interface OrderbookData {
  bids_top_10: Array<{ price: number; amount: number; exchange: string }>;
  asks_top_10: Array<{ price: number; amount: number; exchange: string }>;
  exchanges_count: number;
  spread: number;
  mid_price: number;
  best_bid?: { price: number; amount: number; exchange: string };
  best_ask?: { price: number; amount: number; exchange: string };
}

interface ArbitrageOpp {
  buy_exchange: string;
  sell_exchange: string;
  profit_percent: number;
  buy_price: number;
  sell_price: number;
}

interface WebSocketMessage {
  type: 'welcome' | 'subscribed' | 'unsubscribed' | 'price_update' | 'orderbook_update' | 'arbitrage_update' | 'vwap_history' | 'pong';
  symbol?: string;
  data?: any;
  message?: string;
  channels?: string[];
  symbols?: string[];
  intervals?: any;
  channel?: string;
  timestamp?: string;
}

type CoinDataState = { [key: string]: TickerData | null };
type OrderbookState = { [key: string]: OrderbookData | null };
type ArbitrageState = { [key: string]: ArbitrageOpp[] };
type HistoryState = { [key: string]: Array<{ time: number; value: number; vwap: number }> };

interface UseNewsWebSocketReturn extends CoinDataState {
  connected: boolean;
  lastUpdate: string;
  reconnect: () => void;
  sendMessage: (message: any) => void;
  [key: string]: any;
}

export function useNewsWebSocket(): UseNewsWebSocketReturn {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
  const [connected, setConnected] = useState(false);
  
  // Dynamic state for ALL coins
  const [coinData, setCoinData] = useState<CoinDataState>({});
  const [orderbookData, setOrderbookData] = useState<OrderbookState>({});
  const [arbitrageData, setArbitrageData] = useState<ArbitrageState>({});
  const [historyData, setHistoryData] = useState<HistoryState>({});
  const [lastUpdate, setLastUpdate] = useState<string>('');

  const connect = useCallback(() => {
    try {
      const wsUrl = getWebSocketUrl();
      
      console.log('🔌 Connecting to iNEWS WebSocket:', wsUrl);
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('✅ WebSocket connected');
        setConnected(true);
        
        ws.current?.send(JSON.stringify({ action: 'subscribe', channel: 'price' }));
        ws.current?.send(JSON.stringify({ action: 'subscribe', channel: 'orderbook' }));
        ws.current?.send(JSON.stringify({ action: 'subscribe', channel: 'arbitrage' }));
      };

      ws.current.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          
          switch (message.type) {
            case 'welcome':
              console.log('👋 Welcome message:', message.message);
              break;
              
            case 'subscribed':
              console.log('✅ Subscribed to channel:', message.channel);
              break;
              
            case 'price_update':
              if (message.symbol) {
                const dataKey = message.symbol.replace('/', '_').toLowerCase();
                setCoinData(prev => ({
                  ...prev,
                  [dataKey]: message.data
                }));
                setLastUpdate(new Date().toLocaleTimeString());
                console.log(`📊 Price update for ${message.symbol}:`, message.data?.vwap);
              }
              break;
              
            case 'orderbook_update':
              if (message.symbol) {
                const dataKey = message.symbol.replace('/', '_').toLowerCase();
                setOrderbookData(prev => ({
                  ...prev,
                  [dataKey]: message.data
                }));
                setLastUpdate(new Date().toLocaleTimeString());
              }
              break;
              
            case 'arbitrage_update':
              if (message.symbol) {
                const dataKey = message.symbol.replace('/', '_').toLowerCase();
                setArbitrageData(prev => ({
                  ...prev,
                  [dataKey]: message.data || []
                }));
                setLastUpdate(new Date().toLocaleTimeString());
              }
              break;
              
            case 'vwap_history':
              if (message.symbol && Array.isArray(message.data)) {
                const dataKey = message.symbol.replace('/', '_').toLowerCase();
                const historyKey = `${dataKey.split('_')[0]}History`;
                
                // Deduplicate by timestamp - skip entries with duplicate timestamps
                const seen = new Set<number>();
                const formattedHistory = message.data
                  .filter((item: any) => {
                    const timestamp = item.time; // Backend sends 'time', not 'timestamp'
                    if (seen.has(timestamp)) {
                      return false; // Skip duplicates
                    }
                    seen.add(timestamp);
                    return true;
                  })
                  .map((item: any) => ({
                    time: item.time, // Backend sends Unix timestamp in seconds
                    value: item.value,
                    vwap: item.value
                  }));
                
                console.log(`📈 Loaded ${formattedHistory.length} historical VWAP points for ${message.symbol} (deduplicated from ${message.data.length})`);
                
                setHistoryData(prev => ({
                  ...prev,
                  [historyKey]: formattedHistory
                }));
                
                console.log(`📊 Historical VWAP loaded for ${message.symbol.split('/')[0]}: ${formattedHistory.length} points`);
              }
              break;
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.current.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
      };

      ws.current.onclose = () => {
        console.log('🔌 WebSocket disconnected');
        setConnected(false);
        
        reconnectTimeout.current = setTimeout(() => {
          console.log('🔄 Attempting to reconnect...');
          connect();
        }, 3000);
      };

    } catch (error) {
      console.error('Failed to establish WebSocket connection:', error);
    }
  }, []);

  useEffect(() => {
    connect();
    
    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [connect]);

  const reconnect = useCallback(() => {
    if (ws.current) {
      ws.current.close();
    }
    connect();
  }, [connect]);

  const sendMessage = useCallback((message: any) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, cannot send message:', message);
    }
  }, []);

  // Transform orderbook and arbitrage data to use camelCase keys matching component expectations
  const transformedOrderbooks: { [key: string]: any } = {};
  Object.entries(orderbookData).forEach(([key, value]) => {
    // Convert 'btc_usdt' -> 'btcOrderbook'
    const symbol = key.split('_')[0];
    transformedOrderbooks[`${symbol}Orderbook`] = value;
  });

  const transformedArbitrage: { [key: string]: any } = {};
  Object.entries(arbitrageData).forEach(([key, value]) => {
    // Convert 'btc_usdt' -> 'btcArbitrage'
    const symbol = key.split('_')[0];
    transformedArbitrage[`${symbol}Arbitrage`] = value;
  });

  return {
    connected,
    lastUpdate,
    reconnect,
    sendMessage,
    ...coinData,
    ...historyData,
    ...transformedOrderbooks,
    ...transformedArbitrage
  };
}
