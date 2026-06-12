'use client';

import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

export function startProductTour() {
  const driverObj = driver({
    showProgress: true,
    progressText: '{{current}} of {{total}}',
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    doneBtnText: 'Finish',
    showButtons: ['next', 'previous', 'close'],
    
    popoverClass: 'inews-driver-popover',
    
    onDestroyStarted: () => {
      driverObj.destroy();
      localStorage.setItem('inews_tour_completed', 'true');
    },

    steps: [
      {
        popover: {
          title: '🚀 Welcome to iNEWS',
          description: 'A next-level social media experiment that combines decentralized creator economy with enterprise-grade crypto market intelligence. We\'ve built something unprecedented: real social interaction powered by real-time data from 65+ exchanges tracking 51 major coins. Let\'s explore what makes iNEWS revolutionary!',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '#market-explorer-section',
        popover: {
          title: '📊 Real-Time Market Intelligence',
          description: 'This isn\'t just price tracking—it\'s enterprise-grade market intelligence. We aggregate live data from 65+ global exchanges (Binance, Coinbase, Kraken, Bybit, OKX, and more) calculating VWAP prices, detecting arbitrage opportunities, and providing institutional-level insights. Every price updates in real-time via WebSockets.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '[href="/news/exchanges"]',
        popover: {
          title: '🏦 Exchange Explorer - Find Arbitrage',
          description: 'Compare live prices across 65+ exchanges simultaneously. This is where traders find arbitrage opportunities—when Bitcoin trades at $95,000 on one exchange but $95,500 on another, you\'ll see it instantly. Professional-grade market surveillance.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '[href="/news/drops"]',
        popover: {
          title: '📰 The Drops Feed - Creator Economy',
          description: 'Here\'s where social meets data. Creators publish market analysis, news commentary, and insights—all backed by the real-time market data we aggregate. Filter by Trending, Turbo AI algorithm, or Featured posts. This is the future of informed crypto discussion.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        popover: {
          title: '✨ What Makes This Different?',
          description: 'Traditional social media = opinions without data. Traditional market tools = data without community. iNEWS = both. Creators can reference live prices, exchanges, and trends directly in their content. Readers get context-aware discussions powered by real market intelligence.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '[href="/news/oracle"]',
        popover: {
          title: '🤖 Oracle AI - Your Market Analyst',
          description: 'Ask questions about any coin, exchange, or market trend. Oracle AI (powered by Google Gemini 2.0 Flash) has access to our entire real-time market database. "Why is BTC up today?" "Which exchange has the best ETH price?" "Explain this arbitrage opportunity." Get instant, data-backed answers.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '[href="/news/threads"]',
        popover: {
          title: '💬 Threads - Community Intelligence',
          description: 'Reddit-style discussions but for crypto. Create threads, share analysis, debate market movements—all while having live market data at your fingertips. The best crypto discussions happen when data and community converge.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        popover: {
          title: '🎯 The Vision',
          description: 'iNEWS is building the infrastructure for informed crypto discourse. We believe the future of social media is data-aware, creator-driven, and decentralized. You\'re experiencing version 1.0 of a next-generation platform.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        popover: {
          title: '💡 Quick Tips',
          description: 'Click any coin in the Market Explorer for deep analysis. Use filters in Drops to discover quality content. Ask Oracle AI anything about the markets. Join Threads to connect with other traders and analysts. This is your platform—explore it!',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        popover: {
          title: '🎉 Ready to Explore!',
          description: 'You now understand what makes iNEWS special: real-time market intelligence + social creator economy. Start exploring, creating content, or analyzing markets. This is the future of crypto information. Welcome aboard! 🚀',
        }
      }
    ]
  });

  driverObj.drive();
}

export function hasCompletedTour(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('inews_tour_completed') === 'true';
}

export function resetTour() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('inews_tour_completed');
  }
}
