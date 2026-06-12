'use client';

import { useEffect, useState } from 'react';
import { apiUrl } from '@/lib/api';
import { DollarSign, TrendingUp, TrendingDown, Activity } from 'lucide-react';

export default function MarketValueWidget() {
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [itcPrice, setItcPrice] = useState<number | null>(null);
  const [volume24h, setVolume24h] = useState<number>(0);
  const [high24h, setHigh24h] = useState<number>(0);
  const [low24h, setLow24h] = useState<number>(0);
  const [marketLoading, setMarketLoading] = useState(true);
  
  // Calculator state
  const [usdtAmount, setUsdtAmount] = useState<string>('100');
  const [itcAmount, setItcAmount] = useState<string>('');

  // Detect theme
  useEffect(() => {
    const checkTheme = () => {
      const htmlElement = document.documentElement;
      const theme = htmlElement.getAttribute('data-theme') || 'dark';
      setIsDarkTheme(theme === 'dark');
    };
    
    checkTheme();
    
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class']
    });
    
    return () => observer.disconnect();
  }, []);

  // Fetch market data from backend API (proxied from Interchained seed)
  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        const response = await fetch(apiUrl('/api/market/vwap'));
        const data = await response.json();
        if (data) {
          const { dextrade, vindax, bitstorage } = data;
          
          // Extract prices from all three exchanges
          const dexTradePrice = dextrade?.vwap || dextrade?.last_price || 0;
          const vindaxPrice = vindax?.vwap || vindax?.last_price || 0;
          const bitstoragePrice = bitstorage?.vwap || bitstorage?.last_price || 0;
          
          // Calculate average from available prices
          const prices = [dexTradePrice, vindaxPrice, bitstoragePrice].filter(p => p > 0);
          const vwap = prices.length > 0 
            ? prices.reduce((sum, price) => sum + price, 0) / prices.length
            : 0;
          
          // Calculate total volume from all exchanges
          const dexTradeVolume = dextrade?.volume_24h || 0;
          const vindaxVolume = vindax?.volume_24h || 0;
          const bitstorageVolume = bitstorage?.volume_24h || 0;
          const totalVolume = dexTradeVolume + vindaxVolume + bitstorageVolume;
          
          setItcPrice(vwap);
          setVolume24h(totalVolume);
          
          // Calculate high/low from all available prices
          if (prices.length > 0) {
            setHigh24h(Math.max(...prices));
            setLow24h(Math.min(...prices));
          }
        }
        setMarketLoading(false);
      } catch (error) {
        console.error('Failed to fetch market data:', error);
        setMarketLoading(false);
      }
    };

    fetchMarketData();
    const interval = setInterval(fetchMarketData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Update ITC amount when USDT changes or price updates
  useEffect(() => {
    if (itcPrice && usdtAmount) {
      const usdt = parseFloat(usdtAmount);
      if (!isNaN(usdt) && usdt >= 0) {
        const itc = usdt / itcPrice;
        setItcAmount(itc.toFixed(2));
      }
    }
  }, [usdtAmount, itcPrice]);

  const handleUsdtChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setUsdtAmount(value);
    }
  };

  const handleItcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setItcAmount(value);
      if (itcPrice && value) {
        const itc = parseFloat(value);
        if (!isNaN(itc) && itc >= 0) {
          const usdt = itc * itcPrice;
          setUsdtAmount(usdt.toFixed(2));
        }
      }
    }
  };

  return (
    <div
      style={{
        background: isDarkTheme
          ? 'linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.9) 100%)'
          : 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.9) 100%)',
        borderRadius: '20px',
        padding: '1.5rem',
        boxShadow: isDarkTheme
          ? '0 20px 60px -10px rgba(0, 0, 0, 0.6), 0 0 30px rgba(250, 204, 21, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
          : '0 20px 60px -10px rgba(0, 0, 0, 0.2), 0 0 30px rgba(250, 204, 21, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: `1px solid ${isDarkTheme ? 'rgba(250, 204, 21, 0.2)' : 'rgba(203, 213, 225, 0.3)'}`,
      }}
    >
      {/* Pair Header */}
      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <div
          style={{
            fontSize: '14px',
            fontWeight: '600',
            color: isDarkTheme ? '#9CA3AF' : '#6B7280',
          }}
        >
          ITC / USDT
        </div>
      </div>

      {/* Compact Stats Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '0.5rem',
          marginBottom: '1rem',
        }}
      >
        {/* VWAP Price */}
        <div
          style={{
            background: isDarkTheme
              ? 'rgba(250, 204, 21, 0.1)'
              : 'rgba(250, 204, 21, 0.15)',
            padding: '0.75rem 0.5rem',
            borderRadius: '10px',
            border: `1px solid ${isDarkTheme ? 'rgba(250, 204, 21, 0.2)' : 'rgba(250, 204, 21, 0.3)'}`,
            textAlign: 'center',
          }}
        >
          <DollarSign
            className="w-3.5 h-3.5"
            style={{ color: '#FACC15', margin: '0 auto 0.25rem' }}
          />
          <div
            style={{
              fontSize: '9px',
              color: isDarkTheme ? '#9CA3AF' : '#6B7280',
              marginBottom: '0.25rem',
            }}
          >
            VWAP
          </div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: '#FACC15',
            }}
          >
            {marketLoading ? '--' : `$${itcPrice?.toFixed(4) || '0.0000'}`}
          </div>
        </div>

        {/* 24h High */}
        <div
          style={{
            background: isDarkTheme
              ? 'rgba(16, 185, 129, 0.1)'
              : 'rgba(16, 185, 129, 0.15)',
            padding: '0.75rem 0.5rem',
            borderRadius: '10px',
            border: `1px solid ${isDarkTheme ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.3)'}`,
            textAlign: 'center',
          }}
        >
          <TrendingUp
            className="w-3.5 h-3.5"
            style={{ color: '#10B981', margin: '0 auto 0.25rem' }}
          />
          <div
            style={{
              fontSize: '9px',
              color: isDarkTheme ? '#9CA3AF' : '#6B7280',
              marginBottom: '0.25rem',
            }}
          >
            High
          </div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: '#10B981',
            }}
          >
            {marketLoading ? '--' : `$${high24h.toFixed(4)}`}
          </div>
        </div>

        {/* 24h Low */}
        <div
          style={{
            background: isDarkTheme
              ? 'rgba(239, 68, 68, 0.1)'
              : 'rgba(239, 68, 68, 0.15)',
            padding: '0.75rem 0.5rem',
            borderRadius: '10px',
            border: `1px solid ${isDarkTheme ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.3)'}`,
            textAlign: 'center',
          }}
        >
          <TrendingDown
            className="w-3.5 h-3.5"
            style={{ color: '#EF4444', margin: '0 auto 0.25rem' }}
          />
          <div
            style={{
              fontSize: '9px',
              color: isDarkTheme ? '#9CA3AF' : '#6B7280',
              marginBottom: '0.25rem',
            }}
          >
            Low
          </div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: '#EF4444',
            }}
          >
            {marketLoading ? '--' : `$${low24h.toFixed(4)}`}
          </div>
        </div>

        {/* 24h Volume */}
        <div
          style={{
            background: isDarkTheme
              ? 'rgba(99, 102, 241, 0.1)'
              : 'rgba(99, 102, 241, 0.15)',
            padding: '0.75rem 0.5rem',
            borderRadius: '10px',
            border: `1px solid ${isDarkTheme ? 'rgba(99, 102, 241, 0.2)' : 'rgba(99, 102, 241, 0.3)'}`,
            textAlign: 'center',
          }}
        >
          <Activity
            className="w-3.5 h-3.5"
            style={{ color: '#6366F1', margin: '0 auto 0.25rem' }}
          />
          <div
            style={{
              fontSize: '9px',
              color: isDarkTheme ? '#9CA3AF' : '#6B7280',
              marginBottom: '0.25rem',
            }}
          >
            Volume
          </div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: '#6366F1',
            }}
          >
            {marketLoading ? '--' : `${(volume24h / 1000).toFixed(1)}k`}
          </div>
        </div>
      </div>

      {/* Calculator Section */}
      <div
        style={{
          padding: '1rem',
          background: isDarkTheme
            ? 'rgba(250, 204, 21, 0.05)'
            : 'rgba(250, 204, 21, 0.08)',
          borderRadius: '16px',
          border: `1px solid ${isDarkTheme ? 'rgba(250, 204, 21, 0.15)' : 'rgba(250, 204, 21, 0.2)'}`,
        }}
      >
        <div
          style={{
            fontSize: '11px',
            fontWeight: '600',
            color: isDarkTheme ? '#FACC15' : '#CA8A04',
            marginBottom: '0.75rem',
            textAlign: 'center',
          }}
        >
          Quick Calculator
        </div>

        {/* USDT Input */}
        <div style={{ marginBottom: '0.5rem' }}>
          <label
            style={{
              fontSize: '9px',
              color: isDarkTheme ? '#9CA3AF' : '#6B7280',
              marginBottom: '0.25rem',
              display: 'block',
            }}
          >
            USDT Amount
          </label>
          <input
            type="text"
            value={usdtAmount}
            onChange={handleUsdtChange}
            placeholder="Enter USDT"
            disabled={marketLoading}
            style={{
              width: '100%',
              padding: '0.625rem',
              fontSize: '13px',
              fontWeight: '600',
              background: isDarkTheme ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)',
              border: `1px solid ${isDarkTheme ? 'rgba(250, 204, 21, 0.3)' : 'rgba(203, 213, 225, 0.4)'}`,
              borderRadius: '8px',
              color: isDarkTheme ? 'white' : 'black',
              outline: 'none',
              transition: 'all 0.2s ease',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#FACC15';
              e.target.style.boxShadow = '0 0 0 2px rgba(250, 204, 21, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = isDarkTheme ? 'rgba(250, 204, 21, 0.3)' : 'rgba(203, 213, 225, 0.4)';
              e.target.style.boxShadow = 'none';
            }}
          />
        </div>

        {/* Equals Sign */}
        <div
          style={{
            textAlign: 'center',
            fontSize: '14px',
            color: isDarkTheme ? '#6B7280' : '#9CA3AF',
            margin: '0.375rem 0',
          }}
        >
          ⇅
        </div>

        {/* ITC Input */}
        <div>
          <label
            style={{
              fontSize: '9px',
              color: isDarkTheme ? '#9CA3AF' : '#6B7280',
              marginBottom: '0.25rem',
              display: 'block',
            }}
          >
            ITC Amount
          </label>
          <input
            type="text"
            value={itcAmount}
            onChange={handleItcChange}
            placeholder="Enter ITC"
            disabled={marketLoading}
            style={{
              width: '100%',
              padding: '0.625rem',
              fontSize: '13px',
              fontWeight: '600',
              background: isDarkTheme ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.8)',
              border: `1px solid ${isDarkTheme ? 'rgba(250, 204, 21, 0.3)' : 'rgba(203, 213, 225, 0.4)'}`,
              borderRadius: '8px',
              color: isDarkTheme ? 'white' : 'black',
              outline: 'none',
              transition: 'all 0.2s ease',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#FACC15';
              e.target.style.boxShadow = '0 0 0 2px rgba(250, 204, 21, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = isDarkTheme ? 'rgba(250, 204, 21, 0.3)' : 'rgba(203, 213, 225, 0.4)';
              e.target.style.boxShadow = 'none';
            }}
          />
        </div>
      </div>

      {/* Data Source */}
      <div
        style={{
          textAlign: 'center',
          fontSize: '9px',
          color: isDarkTheme ? '#6B7280' : '#9CA3AF',
          marginTop: '0.75rem',
        }}
      >
        Live data from Dex-Trade, Vindax & Bitstorage
      </div>
    </div>
  );
}
