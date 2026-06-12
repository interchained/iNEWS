'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import axios from 'axios';
import { ArrowDownUp } from 'lucide-react';

function RotatingCoin({ scale = 1 }: { scale?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [color, setColor] = useState('#f0b90b');

  useEffect(() => {
    const updateColor = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      setColor(theme === 'light' ? '#b8890a' : '#f0b90b');
    };
    
    updateColor();
    const observer = new MutationObserver(updateColor);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    
    return () => observer.disconnect();
  }, []);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.015;
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.2;
    }
  });

  return (
    <group scale={scale} rotation={[Math.PI / 3, 0, 0]}>
      <mesh ref={meshRef}>
        <cylinderGeometry args={[1, 1, 0.2, 64]} />
        <meshStandardMaterial
          color={color}
          metalness={0.95}
          roughness={0.05}
          emissive={color}
          emissiveIntensity={0.4}
        />
      </mesh>
      <mesh rotation={meshRef.current?.rotation || [0, 0, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 0.21, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.4}
          side={THREE.BackSide}
        />
      </mesh>
      <pointLight position={[0, 0, 0]} intensity={1} color={color} distance={3} />
    </group>
  );
}

export default function ITCPriceCalculator() {
  const [itcPrice, setItcPrice] = useState<number | null>(null);
  const [amount, setAmount] = useState<string>('1000');
  const [loading, setLoading] = useState(true);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [swapMode, setSwapMode] = useState<'itc' | 'usdt'>('itc');

  useEffect(() => {
    const fetchPrice = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
        const response = await axios.get(`${apiUrl}/api/market/vwap`);
        
        // Extract prices from Dex-Trade, Vindax, and Bitstorage
        const dexPrice = response.data.dextrade?.vwap || 0;
        const vindaxPrice = response.data.vindax?.vwap || 0;
        const bitstoragePrice = response.data.bitstorage?.vwap || 0;
        
        // Calculate average from available prices
        const prices = [dexPrice, vindaxPrice, bitstoragePrice].filter(p => p > 0);
        
        if (prices.length > 0) {
          const avgPrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
          setItcPrice(avgPrice);
          
          // Calculate price change from Dex-Trade if available
          if (response.data.dextrade?.last_price) {
            const change = ((avgPrice - response.data.dextrade.last_price) / response.data.dextrade.last_price) * 100;
            setPriceChange(change);
          }
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch ITC price:', error);
        setLoading(false);
      }
    };

    fetchPrice();
    const interval = setInterval(fetchPrice, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleSwap = () => {
    const newMode = swapMode === 'itc' ? 'usdt' : 'itc';
    setSwapMode(newMode);
    
    if (itcPrice) {
      const numAmount = parseFloat(amount || '0');
      if (newMode === 'usdt') {
        setAmount((numAmount * itcPrice).toFixed(2));
      } else {
        setAmount((numAmount / itcPrice).toFixed(4));
      }
    }
  };

  const itcValue = swapMode === 'itc' 
    ? parseFloat(amount || '0')
    : (itcPrice ? parseFloat(amount || '0') / itcPrice : 0);
    
  const usdtValue = swapMode === 'usdt'
    ? parseFloat(amount || '0')
    : (itcPrice ? parseFloat(amount || '0') * itcPrice : 0);

  return (
    <section className="relative max-w-7xl mx-auto px-6 py-16">
      <div className="relative z-10">
        {/* Professional Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div style={{ width: '48px', height: '48px' }}>
              <Canvas camera={{ position: [0, 0, 4], fov: 50 }}>
                <Suspense fallback={null}>
                  <ambientLight intensity={0.6} />
                  <RotatingCoin scale={0.6} />
                </Suspense>
              </Canvas>
            </div>
            <h3 className="text-3xl md:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-emphasis)', fontFamily: 'system-ui' }}>
              ITC/USDT Exchange
            </h3>
          </div>
          <p className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--text-tertiary)', letterSpacing: '0.1em' }}>
            Real-time Market Price Calculator
          </p>
        </div>

        {/* Main Calculator Card */}
        <div className="max-w-2xl mx-auto">
          <div 
            className="calculator-card stat-card relative p-8 rounded-2xl backdrop-blur-sm transition-all duration-300"
            style={{
              background: 'transparent',
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
            }}
          >
            {/* Professional Market Data */}
            <div className="grid grid-cols-2 gap-4 mb-6 pb-6" 
                 style={{ borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full animate-pulse" 
                       style={{ backgroundColor: 'var(--green)', boxShadow: '0 0 8px var(--green)' }} />
                  <span className="text-xs uppercase tracking-wide font-medium" style={{ color: 'var(--text-tertiary)' }}>Market Price</span>
                </div>
                {loading ? (
                  <div className="text-xl font-bold animate-pulse" style={{ color: 'var(--gold)', fontFamily: 'monospace' }}>Loading...</div>
                ) : (
                  <div className="text-2xl font-bold tracking-tight" style={{ color: 'var(--gold)', fontFamily: 'monospace' }}>
                    ${itcPrice?.toFixed(8) || '0.00000000'}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs uppercase tracking-wide font-medium mb-1" style={{ color: 'var(--text-tertiary)' }}>
                  24H Change
                </div>
                <div className="text-2xl font-bold tracking-tight"
                     style={{ 
                       color: priceChange >= 0 ? 'var(--green)' : 'var(--red)',
                       fontFamily: 'monospace'
                     }}>
                  {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
                </div>
              </div>
            </div>

            {/* Input Section */}
            <div className="mb-4">
              <div className="text-xs uppercase tracking-wider mb-3 font-semibold" style={{ color: 'var(--text-tertiary)', letterSpacing: '0.05em' }}>
                From
              </div>
              <div 
                className="input-container p-6 rounded-xl transition-all duration-300"
                style={{
                  background: 'var(--input-bg)',
                  border: '1px solid var(--glass-border)',
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="calculator-input text-4xl font-bold px-4 py-2 rounded-lg outline-none w-full transition-all duration-300"
                    placeholder={swapMode === 'itc' ? '1000' : '228.00'}
                    style={{ fontFamily: 'monospace' }}
                  />
                  <div 
                    className="currency-badge flex items-center gap-2 px-4 py-3 rounded-xl ml-4 flex-shrink-0"
                    style={{
                      background: swapMode === 'itc' ? 'var(--floating-block-bg)' : 'rgba(16, 185, 129, 0.15)',
                      border: `1px solid ${swapMode === 'itc' ? 'var(--glass-border)' : 'rgba(16, 185, 129, 0.3)'}`,
                    }}
                  >
                    <div 
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black"
                      style={{
                        backgroundColor: swapMode === 'itc' ? 'var(--gold)' : '#10b981',
                        color: '#000',
                      }}
                    >
                      {swapMode === 'itc' ? 'I' : '$'}
                    </div>
                    <span className="font-bold" style={{ color: swapMode === 'itc' ? 'var(--gold)' : '#10b981' }}>
                      {swapMode === 'itc' ? 'ITC' : 'USDT'}
                    </span>
                  </div>
                </div>
                {swapMode === 'itc' && (
                  <div className="text-sm mt-2" style={{ color: 'var(--text-tertiary)' }}>
                    ${usdtValue.toFixed(2)}
                  </div>
                )}
                <div className="flex gap-2 mt-4">
                  {(swapMode === 'itc' ? ['100', '500', '1000', '5000'] : ['50', '100', '500', '1000']).map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setAmount(preset)}
                      className="quick-select-btn px-4 py-2 rounded-lg text-sm font-bold transition-all duration-300"
                      data-active={amount === preset}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Swap Button */}
            <div className="flex justify-center my-6">
              <button
                onClick={handleSwap}
                className="swap-btn p-3 rounded-xl transition-all duration-300 cursor-pointer"
                style={{
                  background: 'var(--floating-block-bg)',
                  border: '1px solid var(--glass-border)',
                  boxShadow: '0 0 20px var(--glow-color)',
                }}
              >
                <ArrowDownUp size={20} style={{ color: 'var(--gold)' }} />
              </button>
            </div>

            {/* Output Section */}
            <div>
              <div className="text-xs uppercase tracking-wider mb-3 font-semibold" style={{ color: 'var(--text-tertiary)', letterSpacing: '0.05em' }}>
                To
              </div>
              <div 
                className="output-container p-6 rounded-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(6, 95, 70, 0.1) 100%)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  boxShadow: '0 0 30px rgba(16, 185, 129, 0.1)',
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-5xl font-bold green-glow" 
                       style={{ 
                         fontFamily: 'monospace',
                         color: 'var(--green)',
                       }}>
                    {swapMode === 'usdt' 
                      ? itcValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
                      : usdtValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                    }
                  </div>
                  <div 
                    className="currency-badge flex items-center gap-2 px-4 py-3 rounded-xl flex-shrink-0"
                    style={{
                      background: swapMode === 'usdt' ? 'var(--floating-block-bg)' : 'rgba(16, 185, 129, 0.15)',
                      border: `1px solid ${swapMode === 'usdt' ? 'var(--glass-border)' : 'rgba(16, 185, 129, 0.4)'}`,
                    }}
                  >
                    <div 
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black"
                      style={{
                        backgroundColor: swapMode === 'usdt' ? 'var(--gold)' : '#10b981',
                        color: '#000',
                      }}
                    >
                      {swapMode === 'usdt' ? 'I' : '$'}
                    </div>
                    <span className="font-bold" style={{ color: swapMode === 'usdt' ? 'var(--gold)' : '#10b981' }}>
                      {swapMode === 'usdt' ? 'ITC' : 'USDT'}
                    </span>
                  </div>
                </div>
                <div className="text-sm mt-2" style={{ color: 'var(--text-tertiary)' }}>
                  {swapMode === 'usdt' 
                    ? `${itcValue.toFixed(2)} ITC = $${usdtValue.toFixed(2)} USDT`
                    : `${itcValue.toFixed(0)} ITC = $${usdtValue.toFixed(2)} USDT`
                  }
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 text-xs"
                 style={{ borderTop: '1px solid var(--border-color)' }}>
              <div className="flex items-center justify-between mb-2">
                <span style={{ color: 'var(--text-tertiary)' }}>
                  Auto-refresh: 60s
                </span>
                <span style={{ color: 'var(--text-tertiary)' }}>
                  Averaging: Dex-Trade, Vindax & Bitstorage
                </span>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                <a
                  href="https://dex-trade.com/spot/trading/ITCUSDT"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="trade-link font-medium transition-all duration-300"
                  style={{ color: 'var(--gold)' }}
                >
                  DEX-Trade →
                </a>
                <span style={{ color: 'var(--text-tertiary)' }}>•</span>
                <a
                  href="https://vindax.com/exchange-base.html?symbol=ITC_USDT"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="trade-link font-medium transition-all duration-300"
                  style={{ color: 'var(--gold)' }}
                >
                  Vindax →
                </a>
                <span style={{ color: 'var(--text-tertiary)' }}>•</span>
                <a
                  href="https://bitstorage.finance/trade/ITC_USDT"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="trade-link font-medium transition-all duration-300"
                  style={{ color: 'var(--gold)' }}
                >
                  Bitstorage →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
