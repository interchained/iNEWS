'use client';

import { useState } from 'react';
import { Search, ChevronDown, ChevronUp, Play, Book, HelpCircle, Mail, Sparkles } from 'lucide-react';
import { startProductTour } from '../../components/iNEWS/ProductTour';
import Link from 'next/link';
import MarkdownRenderer from '@/components/iNEWS/MarkdownRenderer';

interface FAQItem {
  question: string;
  answer: string;
}

interface HelpSection {
  title: string;
  icon: any;
  content: string[];
}

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>('getting-started');

  const faqs: FAQItem[] = [
    {
      question: 'What is iNEWS?',
      answer: 'iNEWS is a next-level social media experiment that combines enterprise-grade crypto market indexing with a decentralized creator economy. We aggregate real-time data from 65+ exchanges for 51 major coins, creating the first platform where social interaction is powered by live market intelligence. Think Bloomberg Terminal meets Twitter, but fully decentralized and creator-driven.'
    },
    {
      question: 'How does the Market Explorer work?',
      answer: 'The Market Explorer provides real-time tracking of 51 major cryptocurrencies across 65+ global exchanges. It shows VWAP prices, 24-hour changes, trading volumes, and supports dual view modes (list and grid). Data updates in real-time via WebSockets.'
    },
    {
      question: 'What is the Drops Feed?',
      answer: 'Drops is a premium curated content feed featuring posts from verified creators and admins. You can filter content by Latest, Trending, Following, Turbo AI algorithm, or Featured posts. It\'s accessible to the public to showcase quality iNEWS content.'
    },
    {
      question: 'How do I become a creator?',
      answer: 'Simply sign up for an iNEWS account! All users can create and publish content through their dashboard. Your posts can appear in the Drops feed and be featured by admins for maximum visibility.'
    },
    {
      question: 'What is Ask AI (Oracle)?',
      answer: 'Oracle AI is your intelligent assistant powered by Google Gemini 2.0 Flash. It can answer questions about crypto markets, explain price movements, analyze trends, and help you navigate the iNEWS platform.'
    },
    {
      question: 'How do Threads work?',
      answer: 'Threads are Reddit-style micro-communities where you can create discussions, join conversations, and engage with other crypto enthusiasts. Threads support markdown, categories, and member management.'
    },
    {
      question: 'What is the Coin Explorer?',
      answer: 'The Coin Explorer provides detailed analysis for individual cryptocurrencies. View real-time charts, compare prices across exchanges, analyze order books, and identify arbitrage opportunities.'
    },
    {
      question: 'How does the Exchange Explorer work?',
      answer: 'The Exchange Explorer lets you compare prices for any coin across 65+ exchanges including Binance, Coinbase, Kraken, and more. Find the best rates and identify price differences between platforms.'
    },
    {
      question: 'Is iNEWS free to use?',
      answer: 'Yes! The core iNEWS platform is free to use. We offer premium subscriptions for enhanced features like higher AI rate limits, earnings multipliers, and exclusive content access.'
    },
    {
      question: 'How can I restart the product tour?',
      answer: 'Click the "Restart Interactive Tour" button below in the Getting Started section, or find it in the Help menu anytime you need a refresher on iNEWS features.'
    }
  ];

  const sections: HelpSection[] = [
    {
      title: 'Getting Started',
      icon: Book,
      content: [
        '**Welcome to iNEWS!** Start by exploring the Market Explorer to see real-time crypto prices from 65+ exchanges.',
        '**Create Your Profile:** Sign up to unlock creator features, post content, and engage with the community.',
        '**Follow Creators:** Discover quality content by following your favorite crypto analysts and news creators.',
        '**Use Ask AI:** Get instant market insights and answers to your crypto questions with our Oracle AI assistant.',
        '**Join Threads:** Participate in community discussions and share your crypto knowledge with others.'
      ]
    },
    {
      title: 'Market Features',
      icon: Search,
      content: [
        '**Market Explorer:** Track 51 major coins with real-time data aggregated from 65+ exchanges. View VWAP prices, 24h changes, and volume.',
        '**Coin Explorer:** Click any coin to see detailed charts, exchange comparisons, order books, and arbitrage opportunities.',
        '**Exchange Explorer:** Compare prices across all exchanges for any coin. Find the best rates and spot price differences.',
        '**Real-Time Updates:** All market data updates via WebSockets for instant price changes and accurate information.',
        '**Dual View Modes:** Switch between list and grid views to customize your market watching experience.'
      ]
    },
    {
      title: 'Creator Tools',
      icon: Sparkles,
      content: [
        '**Dashboard:** Create and manage your content from a centralized creator dashboard.',
        '**Post Editor:** Write articles with markdown support, add images, and choose categories.',
        '**Engagement Metrics:** Track views, likes, and comments on all your posts.',
        '**Featured Posts:** High-quality posts can be featured by admins for maximum visibility on the Drops feed.',
        '**Profile Customization:** Build your creator brand with custom avatars and display names.'
      ]
    },
    {
      title: 'Content Discovery',
      icon: HelpCircle,
      content: [
        '**Drops Feed:** Premium curated content accessible to everyone, showcasing the best of iNEWS.',
        '**Filter Options:** Sort by Latest, Trending, Following, Turbo AI algorithm, or Featured posts.',
        '**Trending Algorithm:** Discover hot topics based on engagement velocity and community interest.',
        '**Turbo AI:** Personalized content recommendations powered by machine learning.',
        '**Featured Content:** Admin-curated gold-standard posts highlighted with special amber styling.'
      ]
    }
  ];

  const filteredFAQs = faqs.filter(faq =>
    searchQuery === '' ||
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a, #1e293b)',
        padding: '80px 20px 100px',
        color: '#fff'
      }}
    >
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '50px' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '16px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(16, 185, 129, 0.1))',
              borderRadius: '20px',
              marginBottom: '24px'
            }}
          >
            <HelpCircle size={48} style={{ color: '#10b981' }} />
          </div>

          <h1
            style={{
              fontSize: '42px',
              fontWeight: '900',
              marginBottom: '16px',
              background: 'linear-gradient(135deg, #10b981, #FFD700)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            Help Center
          </h1>

          <p
            style={{
              fontSize: '18px',
              color: 'rgba(255, 255, 255, 0.7)',
              maxWidth: '600px',
              margin: '0 auto'
            }}
          >
            Everything you need to know about iNEWS - from market intelligence to creator tools
          </p>
        </div>

        {/* Interactive Tour Button */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.05))',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '40px',
            textAlign: 'center'
          }}
        >
          <h3
            style={{
              fontSize: '18px',
              fontWeight: '800',
              color: '#10b981',
              marginBottom: '12px'
            }}
          >
            New to iNEWS?
          </h3>
          <p
            style={{
              fontSize: '14px',
              color: 'rgba(255, 255, 255, 0.7)',
              marginBottom: '20px'
            }}
          >
            Take an interactive tour to learn about all the features
          </p>
          <button
            onClick={() => startProductTour()}
            style={{
              padding: '14px 28px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              border: 'none',
              borderRadius: '12px',
              fontSize: '15px',
              fontWeight: '700',
              color: '#000',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 16px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
            }}
          >
            <Play size={18} />
            Restart Interactive Tour
          </button>
        </div>

        {/* Help Sections */}
        <div style={{ marginBottom: '50px' }}>
          <h2
            style={{
              fontSize: '28px',
              fontWeight: '800',
              marginBottom: '24px',
              color: '#fff'
            }}
          >
            Feature Guides
          </h2>

          {sections.map((section) => {
            const Icon = section.icon;
            const isExpanded = expandedSection === section.title.toLowerCase().replace(' ', '-');

            return (
              <div
                key={section.title}
                style={{
                  background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.9), rgba(30, 30, 30, 0.9))',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  borderRadius: '12px',
                  marginBottom: '12px',
                  overflow: 'hidden',
                  transition: 'all 0.2s ease'
                }}
              >
                <button
                  onClick={() => setExpandedSection(isExpanded ? null : section.title.toLowerCase().replace(' ', '-'))}
                  style={{
                    width: '100%',
                    padding: '20px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    color: '#fff',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(16, 185, 129, 0.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div
                    style={{
                      padding: '12px',
                      background: 'rgba(16, 185, 129, 0.15)',
                      borderRadius: '12px'
                    }}
                  >
                    <Icon size={24} style={{ color: '#10b981' }} />
                  </div>

                  <span
                    style={{
                      flex: 1,
                      textAlign: 'left',
                      fontSize: '18px',
                      fontWeight: '700'
                    }}
                  >
                    {section.title}
                  </span>

                  {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>

                {isExpanded && (
                  <div
                    style={{
                      padding: '0 20px 20px',
                      borderTop: '1px solid rgba(16, 185, 129, 0.1)'
                    }}
                  >
                    {section.content.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          fontSize: '14px',
                          color: 'rgba(255, 255, 255, 0.8)',
                          lineHeight: '1.8',
                          marginBottom: '12px',
                          paddingLeft: '12px',
                          borderLeft: '3px solid rgba(16, 185, 129, 0.3)'
                        }}
                      >
                        <MarkdownRenderer content={item} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* FAQ Section */}
        <div>
          <h2
            style={{
              fontSize: '28px',
              fontWeight: '800',
              marginBottom: '24px',
              color: '#fff'
            }}
          >
            Frequently Asked Questions
          </h2>

          {/* Search Bar */}
          <div
            style={{
              position: 'relative',
              marginBottom: '24px'
            }}
          >
            <Search
              size={20}
              style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'rgba(255, 255, 255, 0.4)'
              }}
            />
            <input
              type="text"
              placeholder="Search help articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 16px 14px 48px',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '12px',
                fontSize: '15px',
                color: '#fff',
                outline: 'none',
                transition: 'all 0.2s ease'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.6)';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.2)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* FAQ Items */}
          {filteredFAQs.map((faq, index) => {
            const isExpanded = expandedFAQ === index;

            return (
              <div
                key={index}
                style={{
                  background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.9), rgba(30, 30, 30, 0.9))',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  borderRadius: '12px',
                  marginBottom: '12px',
                  overflow: 'hidden'
                }}
              >
                <button
                  onClick={() => setExpandedFAQ(isExpanded ? null : index)}
                  style={{
                    width: '100%',
                    padding: '18px 20px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    color: '#fff',
                    textAlign: 'left',
                    fontSize: '16px',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(16, 185, 129, 0.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <span>{faq.question}</span>
                  {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>

                {isExpanded && (
                  <div
                    style={{
                      padding: '0 20px 20px',
                      fontSize: '14px',
                      color: 'rgba(255, 255, 255, 0.8)',
                      lineHeight: '1.7',
                      borderTop: '1px solid rgba(16, 185, 129, 0.1)'
                    }}
                  >
                    <MarkdownRenderer content={faq.answer} />
                  </div>
                )}
              </div>
            );
          })}

          {filteredFAQs.length === 0 && (
            <div
              style={{
                textAlign: 'center',
                padding: '40px',
                color: 'rgba(255, 255, 255, 0.5)'
              }}
            >
              No results found for "{searchQuery}"
            </div>
          )}
        </div>

        {/* Contact Support */}
        <div
          style={{
            marginTop: '50px',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.05))',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '16px',
            padding: '30px',
            textAlign: 'center'
          }}
        >
          <Mail size={32} style={{ color: '#10b981', marginBottom: '16px' }} />
          <h3
            style={{
              fontSize: '20px',
              fontWeight: '800',
              color: '#10b981',
              marginBottom: '12px'
            }}
          >
            Still Need Help?
          </h3>
          <p
            style={{
              fontSize: '14px',
              color: 'rgba(255, 255, 255, 0.7)',
              marginBottom: '20px',
              lineHeight: '1.6'
            }}
          >
            Can't find what you're looking for? Our support team is here to help.
          </p>
          <Link
            href="/bullish-alpha/ask-ai"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              border: 'none',
              borderRadius: '12px',
              fontSize: '15px',
              fontWeight: '700',
              color: '#000',
              textDecoration: 'none',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
              transition: 'all 0.2s ease'
            }}
          >
            <Sparkles size={18} />
            Ask Oracle AI
          </Link>
        </div>
      </div>
    </div>
  );
}
