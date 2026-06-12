'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Package, DollarSign, Target, Calendar, TrendingUp, AlertCircle, CheckCircle, Image as ImageIcon, Link as LinkIcon, FileText } from 'lucide-react';
import { getApiUrl } from '@/lib/api';

const API_URL = getApiUrl();

interface AdRates {
  daily_minimum_usdx: number;
  ppc_rate: number;
  ppi_rate: number;
}

const PACKAGES = [
  { days: 7, label: '1 Week', popular: false },
  { days: 14, label: '2 Weeks', popular: false },
  { days: 30, label: '1 Month', popular: true },
  { days: 60, label: '2 Months', popular: false },
  { days: 90, label: '3 Months', popular: false },
  { days: 180, label: '6 Months', popular: false },
  { days: 365, label: '1 Year', popular: false },
];

export default function CreateAdCampaignPage() {
  const router = useRouter();
  
  const [rates, setRates] = useState<AdRates | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  const [packageDays, setPackageDays] = useState(30);
  const [contentType, setContentType] = useState<'markdown' | 'image'>('markdown');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [ctaText, setCtaText] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [dailyBudgetCap, setDailyBudgetCap] = useState('10.00');

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/ads/rates`, { withCredentials: true });
      setRates(response.data.rates);
    } catch (err: any) {
      setError('Failed to load advertising rates. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const calculateUpfrontCost = () => {
    if (!rates) return 0;
    return packageDays * rates.daily_minimum_usdx;
  };

  const handleSubmit = async () => {
    if (!title.trim() || (!content.trim() && !imageUrl.trim()) || !ctaText.trim() || !ctaUrl.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await axios.post(
        `${API_URL}/api/inews/ads/create`,
        {
          title,
          content: contentType === 'markdown' ? content : '',
          content_type: contentType,
          image_url: contentType === 'image' ? imageUrl : null,
          cta_text: ctaText,
          cta_url: ctaUrl,
          package_days: packageDays,
          daily_budget_cap: parseFloat(dailyBudgetCap),
        },
        { withCredentials: true }
      );
      
      setSuccess(true);
      setTimeout(() => {
        router.push('/news/advertise/my-ads');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create ad campaign');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !rates) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '48px', height: '48px', border: '4px solid rgba(132, 204, 22, 0.2)', borderTop: '4px solid #FFD700', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
          <p style={{ marginTop: '16px', color: '#FFD700', fontSize: '16px', fontWeight: '600' }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!rates) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div style={{ textAlign: 'center' }}>
          <AlertCircle style={{ width: '48px', height: '48px', color: '#ef4444', margin: '0 auto' }} />
          <p style={{ marginTop: '16px', color: '#fff', fontSize: '18px', fontWeight: '600' }}>Failed to load advertising rates</p>
          <button
            onClick={() => window.location.reload()}
            style={{ marginTop: '20px', padding: '12px 24px', background: '#FFD700', color: '#000', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '20px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '32px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#fff', marginBottom: '8px', textShadow: '0 0 20px rgba(132, 204, 22, 0.3)' }}>
            Create Ad Campaign
          </h1>
          <p style={{ color: '#888', fontSize: '16px' }}>
            Promote your content across iNEWS comment sections
          </p>
        </div>

        <div style={{ background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px', padding: '32px', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
          
          {success && (
            <div style={{ marginBottom: '24px', padding: '16px', background: 'rgba(132, 204, 22, 0.1)', border: '1px solid #FFD700', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <CheckCircle style={{ width: '24px', height: '24px', color: '#FFD700', flexShrink: 0 }} />
              <div>
                <p style={{ color: '#FFD700', fontWeight: '600', marginBottom: '4px' }}>Campaign Created!</p>
                <p style={{ color: '#aaa', fontSize: '14px' }}>Redirecting to My Ads...</p>
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginBottom: '24px', padding: '16px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <AlertCircle style={{ width: '24px', height: '24px', color: '#ef4444', flexShrink: 0 }} />
              <p style={{ color: '#ef4444', fontWeight: '600' }}>{error}</p>
            </div>
          )}

          <div style={{ marginBottom: '32px' }}>
            <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '12px', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              <Package style={{ width: '16px', height: '16px', display: 'inline', marginRight: '8px' }} />
              Select Package Duration
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
              {PACKAGES.map((pkg) => (
                <button
                  key={pkg.days}
                  onClick={() => setPackageDays(pkg.days)}
                  style={{
                    position: 'relative',
                    padding: '16px 12px',
                    background: packageDays === pkg.days ? 'linear-gradient(135deg, #FFD700, #65a30d)' : 'rgba(132, 204, 22, 0.05)',
                    border: `2px solid ${packageDays === pkg.days ? '#FFD700' : 'rgba(132, 204, 22, 0.2)'}`,
                    borderRadius: '12px',
                    color: packageDays === pkg.days ? '#000' : '#fff',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    textAlign: 'center',
                  }}
                  onMouseEnter={(e) => {
                    if (packageDays !== pkg.days) {
                      e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.4)';
                      e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (packageDays !== pkg.days) {
                      e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.2)';
                      e.currentTarget.style.background = 'rgba(132, 204, 22, 0.05)';
                    }
                  }}
                >
                  {pkg.popular && (
                    <div style={{ position: 'absolute', top: '-8px', right: '-8px', background: '#FFD700', color: '#000', fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '12px', textTransform: 'uppercase' }}>
                      Popular
                    </div>
                  )}
                  <div style={{ fontSize: '12px', marginBottom: '4px' }}>{pkg.days} days</div>
                  <div style={{ fontSize: '16px' }}>{pkg.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '32px' }}>
            <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '12px', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              <FileText style={{ width: '16px', height: '16px', display: 'inline', marginRight: '8px' }} />
              Content Type
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <button
                onClick={() => setContentType('markdown')}
                style={{
                  padding: '16px',
                  background: contentType === 'markdown' ? 'linear-gradient(135deg, #FFD700, #65a30d)' : 'rgba(132, 204, 22, 0.05)',
                  border: `2px solid ${contentType === 'markdown' ? '#FFD700' : 'rgba(132, 204, 22, 0.2)'}`,
                  borderRadius: '12px',
                  color: contentType === 'markdown' ? '#000' : '#fff',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
              >
                📝 Markdown Content
              </button>
              <button
                onClick={() => setContentType('image')}
                style={{
                  padding: '16px',
                  background: contentType === 'image' ? 'linear-gradient(135deg, #FFD700, #65a30d)' : 'rgba(132, 204, 22, 0.05)',
                  border: `2px solid ${contentType === 'image' ? '#FFD700' : 'rgba(132, 204, 22, 0.2)'}`,
                  borderRadius: '12px',
                  color: contentType === 'image' ? '#000' : '#fff',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
              >
                🖼️ Image + CTA
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
              Ad Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Your attention-grabbing headline..."
              maxLength={200}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px',
              }}
            />
          </div>

          {contentType === 'markdown' ? (
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                Ad Content (Markdown) *
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your ad content using Markdown..."
                rows={8}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(132, 204, 22, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px',
                  fontFamily: 'monospace',
                  resize: 'vertical',
                }}
              />
            </div>
          ) : (
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                <ImageIcon style={{ width: '16px', height: '16px', display: 'inline', marginRight: '8px' }} />
                Image URL *
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/your-image.png"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(132, 204, 22, 0.2)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '16px',
                }}
              />
              <p style={{ marginTop: '8px', color: '#888', fontSize: '13px' }}>
                ⚠️ Image must be exactly <strong style={{ color: '#FFD700' }}>1200x630 pixels</strong> (PNG format). We'll download, validate, and convert it to PNG automatically for security.
              </p>
            </div>
          )}

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
              CTA Button Text *
            </label>
            <input
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              placeholder="Learn More"
              maxLength={50}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px',
              }}
            />
          </div>

          <div style={{ marginBottom: '32px' }}>
            <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
              <LinkIcon style={{ width: '16px', height: '16px', display: 'inline', marginRight: '8px' }} />
              CTA URL *
            </label>
            <input
              type="url"
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              placeholder="https://your-website.com"
              style={{
                width: '100%',
                padding: '12px 16px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px',
              }}
            />
          </div>

          <div style={{ marginBottom: '32px' }}>
            <label style={{ display: 'block', color: '#FFD700', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
              <Target style={{ width: '16px', height: '16px', display: 'inline', marginRight: '8px' }} />
              Daily Budget Cap (USDx)
            </label>
            <input
              type="number"
              value={dailyBudgetCap}
              onChange={(e) => setDailyBudgetCap(e.target.value)}
              min={rates.daily_minimum_usdx}
              step="0.01"
              style={{
                width: '200px',
                padding: '12px 16px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px',
              }}
            />
            <p style={{ marginTop: '8px', color: '#888', fontSize: '14px' }}>
              Maximum daily spend including impressions & clicks
            </p>
          </div>

          <div style={{ background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1), rgba(101, 163, 13, 0.1))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', padding: '24px', marginBottom: '32px' }}>
            <h3 style={{ color: '#FFD700', fontWeight: '700', marginBottom: '16px', fontSize: '18px' }}>
              <DollarSign style={{ width: '20px', height: '20px', display: 'inline', marginRight: '8px' }} />
              Payment Summary
            </h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '8px' }}>
                <span style={{ color: '#aaa' }}>Package Duration:</span>
                <span style={{ color: '#fff', fontWeight: '600' }}>{packageDays} days</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '8px' }}>
                <span style={{ color: '#aaa' }}>Daily Minimum:</span>
                <span style={{ color: '#fff', fontWeight: '600' }}>${rates.daily_minimum_usdx.toFixed(2)} USDx</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '8px' }}>
                <span style={{ color: '#aaa' }}>Impression Rate:</span>
                <span style={{ color: '#fff', fontWeight: '600' }}>${rates.ppi_rate.toFixed(4)} USDx</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '8px' }}>
                <span style={{ color: '#aaa' }}>Click Rate:</span>
                <span style={{ color: '#fff', fontWeight: '600' }}>${rates.ppc_rate.toFixed(4)} USDx</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', background: 'linear-gradient(135deg, #FFD700, #65a30d)', borderRadius: '8px', marginTop: '8px' }}>
                <span style={{ color: '#000', fontWeight: '700', fontSize: '16px' }}>Upfront Payment:</span>
                <span style={{ color: '#000', fontWeight: '700', fontSize: '20px' }}>${calculateUpfrontCost().toFixed(2)} USDx</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || success}
            style={{
              width: '100%',
              padding: '16px',
              background: submitting || success ? '#666' : 'linear-gradient(135deg, #FFD700, #65a30d)',
              color: '#000',
              border: 'none',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: '700',
              cursor: submitting || success ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 20px rgba(132, 204, 22, 0.3)',
            }}
            onMouseEnter={(e) => {
              if (!submitting && !success) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 30px rgba(132, 204, 22, 0.5)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(132, 204, 22, 0.3)';
            }}
          >
            {submitting ? 'Creating Campaign...' : success ? 'Campaign Created!' : `Create Campaign - Pay $${calculateUpfrontCost().toFixed(2)} USDx`}
          </button>
        </div>
      </div>
    </div>
  );
}
