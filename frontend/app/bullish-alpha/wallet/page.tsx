"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { useSwipeable } from "react-swipeable";
import {
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Bitcoin,
  Info,
  Copy,
  Check,
  FileText,
  ExternalLink,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import NewsEpicModal from "../components/NewsEpicModal";

const API_URL = getApiUrl();

interface Balance {
  available: number;
  pending_earnings: number;
  total_earned: number;
  total_spent: number;
  total_withdrawn: number;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  created_at: string;
  reference_id?: string;  // Payment ID for deposits
  metadata?: any;
}

interface Withdrawal {
  id: string;
  usdx_amount: number;
  final_itc_amount: number;
  itc_address: string;
  status: string;
  txid: string;  // Blockchain transaction ID (proof of payment)
  tx_id: string; // Internal transaction ID
  created_at: string;
  completed_at: string;
  breakdown?: {
    usdx_requested: number;
    processing_fee: number;
    usdx_after_fee: number;
    otc_rate: number;
    gross_itc_amount: number;
    revenue_share_percent: number;
    revenue_share_itc: number;
    final_itc_received: number;
    network_fee: number;
  };
}

interface WithdrawalSuccessData {
  txid: string;
  itc_address: string;
  breakdown?: {
    usdx_requested: number;
    processing_fee: number;
    usdx_after_fee: number;
    otc_rate: number;
    gross_itc_amount: number;
    revenue_share_percent: number;
    revenue_share_itc: number;
    final_itc_received: number;
  };
  // Legacy support
  itc_amount?: number;
}

export default function WalletPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showSubscriptionSuccess, setShowSubscriptionSuccess] = useState(false);
  
  const [topUpAmount, setTopUpAmount] = useState("");
  const [topUpCurrency, setTopUpCurrency] = useState("usdtbsc");
  const [topUpLoading, setTopUpLoading] = useState(false);
  
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawAddress, setWithdrawAddress] = useState("");
  const [withdraw2FA, setWithdraw2FA] = useState("");
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawSuccess, setWithdrawSuccess] = useState<WithdrawalSuccessData | null>(null);
  const [withdrawPage, setWithdrawPage] = useState(1); // Pagination: 1 = Info, 2 = Form, 3 = Breakdown + 2FA
  const [withdrawBreakdown, setWithdrawBreakdown] = useState<{
    usdx_requested: number;
    processing_fee: number;
    usdx_after_fee: number;
    otc_rate: number;
    gross_itc_amount: number;
    revenue_share_percent: number;
    revenue_share_itc: number;
    final_itc_received: number;
  } | null>(null);
  
  const [otcRate, setOtcRate] = useState<{
    itc_per_usdx: number;
    usdx_per_itc: number;
    spread_pct: number;
    itc_reserve?: number;
    usdx_supply?: number;
    paused?: boolean;
    last_updated?: string;
  } | null>(null);
  
  const [withdrawalSettings, setWithdrawalSettings] = useState<{
    minimum_amount: number;  // Minimum withdrawal in USDx (e.g., 10.0)
    processing_fee: number;  // Flat fee in USDx (e.g., 2.0)
    revenue_share_percent: number;  // Percentage (e.g., 10.0)
  } | null>(null);
  
  const [activeTab, setActiveTab] = useState<"transactions" | "withdrawals">("transactions");
  
  const [paymentId, setPaymentId] = useState("");
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // EPIC Modal State
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'info' | 'warning';
    title: string;
    message: string;
    details?: string;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: '',
  });

  const showModal = (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string, details?: string) => {
    setModalState({ isOpen: true, type, title, message, details });
  };

  const closeModal = () => {
    setModalState({ ...modalState, isOpen: false });
  };

  // Swipe handlers for withdrawal modal pagination (3 pages)
  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (withdrawPage === 1) {
        setWithdrawPage(2); // Swipe left = next page
      } else if (withdrawPage === 2 && withdrawBreakdown) {
        setWithdrawPage(3); // Can only go to page 3 if breakdown is approved
      }
    },
    onSwipedRight: () => {
      if (withdrawPage === 2) {
        setWithdrawPage(1); // Swipe right = back to info
      } else if (withdrawPage === 3) {
        setWithdrawPage(2); // Back to form
      }
    },
    trackMouse: false, // Disable mouse swiping to avoid conflicts with form inputs
    preventScrollOnSwipe: true,
  });

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      try {
        // Check if user is authenticated
        await axios.get(`${API_URL}/api/inews/auth/me`, {
          withCredentials: true,
        });
        
        // User is authenticated, fetch wallet data
        fetchWalletData();
        fetchOtcRate();
        fetchWithdrawalSettings();
      } catch (error: any) {
        // User is not authenticated - redirect to login
        if (error.response?.status === 401) {
          router.push("/news/auth/login");
        }
      }
    };

    checkAuthAndFetch();
    
    // Check for subscription success
    const subscriptionSuccess = searchParams.get("success");
    if (subscriptionSuccess === "subscription") {
      setShowSubscriptionSuccess(true);
      setTimeout(() => {
        window.history.replaceState({}, "", "/news/wallet");
      }, 3000);
    }
    
    // Check for payment status from NowPayments redirect
    const paymentStatus = searchParams.get("payment");
    if (paymentStatus === "success") {
      setTimeout(() => {
        window.history.replaceState({}, "", "/news/wallet");
      }, 3000);
    }
  }, [searchParams, router]);

  const fetchOtcRate = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/wallet/otc-rate`);
      setOtcRate(response.data.rate);
    } catch (error) {
      console.error("Failed to fetch OTC rate:", error);
    }
  };

  const fetchWithdrawalSettings = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/wallet/withdrawal-settings`);
      setWithdrawalSettings(response.data.settings);
    } catch (error) {
      console.error("Failed to fetch withdrawal settings:", error);
    }
  };

  const fetchWalletData = async () => {
    try {
      const [balanceRes, txRes, withdrawalRes] = await Promise.all([
        axios.get(`${API_URL}/api/inews/wallet/balance`, {
          withCredentials: true
        }),
        axios.get(`${API_URL}/api/inews/wallet/transactions`, {
          withCredentials: true
        }),
        axios.get(`${API_URL}/api/inews/wallet/withdrawals`, {
          withCredentials: true
        }),
      ]);

      setBalance(balanceRes.data.balance);
      setTransactions(txRes.data.transactions || []);
      setWithdrawals(withdrawalRes.data.withdrawals || []);
    } catch (error: any) {
      console.error("Failed to fetch wallet data:", error);
      if (error.response?.status === 401) {
        router.push("/news/auth/login");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTopUp = async () => {
    const amount = parseFloat(topUpAmount);
    if (isNaN(amount) || amount < 5) {
      showModal('warning', 'Minimum Amount Required', 'Top-up must be at least $5.00 USDx', 'Please enter an amount of $5.00 or higher to proceed with the deposit.');
      return;
    }
    if (amount > 10000) {
      showModal('warning', 'Maximum Amount Exceeded', 'Top-up cannot exceed $10,000.00 USDx', 'For security reasons, the maximum single deposit is $10,000.00 USDx.');
      return;
    }

    setTopUpLoading(true);
    try {
      const response = await axios.post(
        `${API_URL}/api/inews/wallet/topup`,
        {
          amount,
          currency: topUpCurrency,
        },
        {
          withCredentials: true
        }
      );

      // Redirect to NowPayments invoice
      window.location.href = response.data.invoice.invoice_url;
    } catch (error: any) {
      console.error("Top-up failed:", error);
      showModal('error', 'Top-Up Failed', error.response?.data?.detail || 'Failed to create top-up invoice', 'Please try again or contact support if the issue persists.');
    } finally {
      setTopUpLoading(false);
    }
  };

  const handleApproveWithdrawal = () => {
    const amount = parseFloat(withdrawAmount);
    const minAmount = withdrawalSettings?.minimum_amount || 10.0;
    if (isNaN(amount) || amount < minAmount) {
      showModal('warning', 'Minimum Withdrawal Amount', `Withdrawal must be at least $${minAmount.toFixed(2)} USDx`, `Please enter an amount of $${minAmount.toFixed(2)} or higher to proceed.`);
      return;
    }
    if (!withdrawAddress) {
      showModal('warning', 'Address Required', 'Please enter a valid ITC wallet address', 'You must provide an ITC wallet address to receive your withdrawal.');
      return;
    }
    if (!withdrawAddress.startsWith("itc1q")) {
      showModal('error', 'Invalid Address Format', 'ITC address must start with "itc1q..."', 'Please verify your ITC wallet address and try again.');
      return;
    }
    if (!balance || amount > balance.available) {
      showModal('error', 'Insufficient Balance', `Available balance: $${balance?.available.toFixed(2) || '0.00'} USDx`, 'You do not have enough USDx to complete this withdrawal.');
      return;
    }
    if (!otcRate) {
      showModal('warning', 'Rate Unavailable', 'OTC conversion rate not available', 'Please wait a moment and try again.');
      return;
    }

    // Calculate breakdown (same logic as backend)
    // Processing fee is a FLAT FEE (e.g., $2.00), not percentage
    const processingFee = withdrawalSettings?.processing_fee || 2.0; // Flat fee in USDx
    const usdxAfterFee = amount - processingFee;
    const grossItcAmount = usdxAfterFee / otcRate.usdx_per_itc;
    
    // Revenue share is PERCENTAGE-BASED (e.g., 10%)
    const revenueSharePercent = withdrawalSettings?.revenue_share_percent || 10; // Backend will use actual value
    const revenueShareItc = grossItcAmount * (revenueSharePercent / 100);
    const finalItcReceived = grossItcAmount - revenueShareItc;

    setWithdrawBreakdown({
      usdx_requested: amount,
      processing_fee: processingFee,
      usdx_after_fee: usdxAfterFee,
      otc_rate: otcRate.usdx_per_itc,
      gross_itc_amount: grossItcAmount,
      revenue_share_percent: revenueSharePercent,
      revenue_share_itc: revenueShareItc,
      final_itc_received: finalItcReceived,
    });

    // Go to page 3 (breakdown + 2FA)
    setWithdrawPage(3);
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    const minAmount = withdrawalSettings?.minimum_amount || 10.0;
    if (isNaN(amount) || amount < minAmount) {
      showModal('warning', 'Minimum Withdrawal Amount', `Withdrawal must be at least $${minAmount.toFixed(2)} USDx`, `Please enter an amount of $${minAmount.toFixed(2)} or higher to proceed.`);
      return;
    }
    if (!withdrawAddress) {
      showModal('warning', 'Address Required', 'Please enter a valid ITC wallet address', 'You must provide an ITC wallet address to receive your withdrawal.');
      return;
    }
    if (!withdrawAddress.startsWith("itc1q")) {
      showModal('error', 'Invalid Address Format', 'ITC address must start with "itc1q..."', 'Please verify your ITC wallet address and try again.');
      return;
    }
    if (!balance || amount > balance.available) {
      showModal('error', 'Insufficient Balance', `Available balance: $${balance?.available.toFixed(2) || '0.00'} USDx`, 'You do not have enough USDx to complete this withdrawal.');
      return;
    }

    setWithdrawLoading(true);
    try {
      const response = await axios.post(
        `${API_URL}/api/inews/wallet/withdraw`,
        {
          amount,
          itc_address: withdrawAddress,
          two_factor_code: withdraw2FA || undefined
        },
        {
          withCredentials: true
        }
      );

      // Show success modal
      setWithdrawSuccess({
        txid: response.data.withdrawal.txid,
        itc_address: withdrawAddress,
        breakdown: response.data.withdrawal.breakdown,
        itc_amount: response.data.withdrawal.breakdown?.final_itc_received || response.data.withdrawal.itc_amount
      });
      setShowWithdrawModal(false);
      setWithdrawAmount("");
      setWithdrawAddress("");
      setWithdraw2FA("");
      setWithdrawPage(1); // Reset to page 1
      setWithdrawBreakdown(null); // Clear breakdown
      fetchWalletData();
    } catch (error: any) {
      console.error("Withdrawal failed:", error);
      showModal('error', 'Withdrawal Failed', error.response?.data?.detail || 'Unable to process withdrawal', 'Please check your 2FA code and try again, or contact support if the issue persists.');
    } finally {
      setWithdrawLoading(false);
    }
  };

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const handleVerifyPayment = async () => {
    if (!paymentId || paymentId.trim().length < 10) {
      showModal('warning', 'Invalid Payment ID', 'Please enter a valid Payment ID from NowPayments', 'Payment IDs are typically 10+ characters long. You can find this in your payment confirmation.');
      return;
    }

    setVerifyLoading(true);
    try {
      const response = await axios.post(
        `${API_URL}/api/inews/wallet/verify-payment`,
        { payment_id: paymentId.trim() },
        { withCredentials: true }
      );

      setVerificationSuccess(true);
      setPaymentId("");
      setTimeout(() => {
        setVerificationSuccess(false);
        fetchWalletData();
      }, 3000);
    } catch (error: any) {
      console.error("Payment verification failed:", error);
      showModal('error', 'Payment Verification Failed', error.response?.data?.detail || 'Unable to verify payment', 'Please ensure the payment ID is correct and that the payment has been completed. If you just made the payment, wait a few minutes before verifying.');
    } finally {
      setVerifyLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const itcConversionRate = otcRate ? otcRate.usdx_per_itc : 0.02; // Use live rate or fallback
  const withdrawAmountNum = parseFloat(withdrawAmount) || 0;
  const estimatedITC = withdrawAmountNum / itcConversionRate;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
      paddingTop: '80px',
      paddingBottom: '96px'
    }}>
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '0 16px'
      }}>
        {/* Header */}
        <div style={{ marginBottom: '40px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '12px'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              borderRadius: '16px',
              padding: '12px',
              boxShadow: '0 8px 24px rgba(59, 130, 246, 0.3)'
            }}>
              <Wallet style={{ width: '32px', height: '32px', color: '#ffffff' }} />
            </div>
            <h1 style={{
              fontSize: 'clamp(32px, 5vw, 48px)',
              fontWeight: '800',
              background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: 0
            }}>
              USDx Wallet
            </h1>
          </div>
          <p style={{
            color: '#94a3b8',
            fontSize: '18px',
            margin: 0
          }}>
            Secure banking for the decentralized economy
          </p>
        </div>

        {/* Success message - PREMIUM BANKING DESIGN */}
        {searchParams.get("payment") === "success" && (
          <div style={{
            marginBottom: '24px',
            padding: '20px 24px',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.08) 100%)',
            border: '2px solid rgba(16, 185, 129, 0.4)',
            borderRadius: '16px',
            boxShadow: '0 8px 20px rgba(16, 185, 129, 0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <CheckCircle2 style={{ width: '24px', height: '24px', color: '#10b981', flexShrink: 0 }} />
            <p style={{
              color: '#d1fae5',
              fontSize: '15px',
              fontWeight: '600',
              margin: 0
            }}>
              Payment successful! Your USDx balance will be credited shortly.
            </p>
          </div>
        )}

        {/* Balance Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '24px',
          marginBottom: '32px'
        }}>
          {/* Available Balance - PREMIUM BANKING CARD */}
          <div style={{
            background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #2563eb 100%)',
            borderRadius: '20px',
            padding: '28px',
            boxShadow: '0 20px 60px rgba(37, 99, 235, 0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Card Glow Effect */}
            <div style={{
              position: 'absolute',
              top: '-50%',
              right: '-20%',
              width: '250px',
              height: '250px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)',
              borderRadius: '50%',
              filter: 'blur(40px)'
            }} />
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
              position: 'relative'
            }}>
              <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', fontWeight: '600', margin: 0 }}>
                Available Balance
              </p>
              <div style={{
                background: 'rgba(255,255,255,0.2)',
                borderRadius: '12px',
                padding: '8px',
                backdropFilter: 'blur(10px)'
              }}>
                <DollarSign style={{ width: '20px', height: '20px', color: '#ffffff' }} />
              </div>
            </div>
            <p style={{
              fontSize: '44px',
              fontWeight: '800',
              color: '#ffffff',
              margin: '16px 0 24px 0',
              position: 'relative',
              letterSpacing: '-0.5px'
            }}>
              ${balance?.available.toFixed(2)}
            </p>
            <div style={{ display: 'flex', gap: '12px', position: 'relative' }}>
              <button
                onClick={() => setShowTopUpModal(true)}
                style={{
                  flex: 1,
                  background: 'rgba(255,255,255,0.95)',
                  color: '#1e40af',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '14px 20px',
                  fontWeight: '700',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                }}
              >
                <ArrowDownToLine style={{ width: '16px', height: '16px' }} />
                Top Up
              </button>
              <button
                onClick={() => {
                  setShowWithdrawModal(true);
                  setWithdrawPage(1); // Always start at page 1
                }}
                style={{
                  flex: 1,
                  background: 'rgba(255,255,255,0.15)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '12px',
                  padding: '14px 20px',
                  fontWeight: '700',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.2s ease',
                  backdropFilter: 'blur(10px)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.25)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.15)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <ArrowUpFromLine style={{ width: '16px', height: '16px' }} />
                Withdraw
              </button>
            </div>
          </div>

          {/* Total Earned - SUCCESS GREEN CARD */}
          <div style={{
            background: 'linear-gradient(135deg, #065f46 0%, #047857 50%, #10b981 100%)',
            borderRadius: '20px',
            padding: '28px',
            boxShadow: '0 20px 60px rgba(16, 185, 129, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: '-50%',
              right: '-20%',
              width: '250px',
              height: '250px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)',
              borderRadius: '50%',
              filter: 'blur(40px)'
            }} />
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
              position: 'relative'
            }}>
              <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', fontWeight: '600', margin: 0 }}>
                Total Earned
              </p>
              <div style={{
                background: 'rgba(255,255,255,0.2)',
                borderRadius: '12px',
                padding: '8px',
                backdropFilter: 'blur(10px)'
              }}>
                <TrendingUp style={{ width: '20px', height: '20px', color: '#ffffff' }} />
              </div>
            </div>
            <p style={{
              fontSize: '44px',
              fontWeight: '800',
              color: '#ffffff',
              margin: '16px 0 8px 0',
              position: 'relative',
              letterSpacing: '-0.5px'
            }}>
              ${balance?.total_earned.toFixed(2)}
            </p>
            <p style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: '13px',
              margin: 0,
              position: 'relative'
            }}>
              From tips, subscriptions, and airdrops
            </p>
          </div>

          {/* Total Withdrawn - SLATE CARD */}
          <div style={{
            background: 'linear-gradient(135deg, #334155 0%, #475569 50%, #64748b 100%)',
            borderRadius: '20px',
            padding: '28px',
            boxShadow: '0 20px 60px rgba(71, 85, 105, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: '-50%',
              right: '-20%',
              width: '250px',
              height: '250px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
              borderRadius: '50%',
              filter: 'blur(40px)'
            }} />
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
              position: 'relative'
            }}>
              <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', fontWeight: '600', margin: 0 }}>
                Total Withdrawn
              </p>
              <div style={{
                background: 'rgba(255,255,255,0.2)',
                borderRadius: '12px',
                padding: '8px',
                backdropFilter: 'blur(10px)'
              }}>
                <TrendingDown style={{ width: '20px', height: '20px', color: '#ffffff' }} />
              </div>
            </div>
            <p style={{
              fontSize: '44px',
              fontWeight: '800',
              color: '#ffffff',
              margin: '16px 0 8px 0',
              position: 'relative',
              letterSpacing: '-0.5px'
            }}>
              ${balance?.total_withdrawn.toFixed(2)}
            </p>
            <p style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: '13px',
              margin: 0,
              position: 'relative'
            }}>
              Converted to ITC via OTC trade
            </p>
          </div>
        </div>

        {/* Manual Payment Verification - Premium Card */}
        <div 
          style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.08) 100%)',
            backdropFilter: 'blur(20px)',
            border: '2px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '24px',
            padding: '32px',
            marginBottom: '32px',
            boxShadow: '0 20px 60px rgba(16, 185, 129, 0.15), 0 0 40px rgba(16, 185, 129, 0.1)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Glow Effect */}
          <div style={{
            position: 'absolute',
            top: '-50%',
            right: '-20%',
            width: '300px',
            height: '300px',
            background: 'radial-gradient(circle, rgba(16, 185, 129, 0.2) 0%, transparent 70%)',
            filter: 'blur(40px)',
            pointerEvents: 'none'
          }} />

          {/* Header with Money Emojis */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', position: 'relative' }}>
            <div style={{
              fontSize: '32px',
              filter: 'drop-shadow(0 0 10px rgba(16, 185, 129, 0.5))'
            }}>💰</div>
            <h3 style={{
              fontSize: '24px',
              fontWeight: '700',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: 0
            }}>
              Verify Your Crypto Payment
            </h3>
            <div style={{
              fontSize: '24px',
              filter: 'drop-shadow(0 0 10px rgba(16, 185, 129, 0.5))'
            }}>💵</div>
          </div>

          {/* Educational Info Box */}
          <div style={{
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'start' }}>
              <Info className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
              <div>
                <p style={{ color: '#d1fae5', fontWeight: '600', marginBottom: '8px', fontSize: '15px' }}>
                  🔒 Secure Manual Verification Process
                </p>
                <p style={{ color: '#a7f3d0', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>
                  After completing your payment through NowPayments, <strong>save your Payment ID</strong> and return to this page. 
                  Enter your Payment ID below to verify and credit your USDx balance. This secure process prevents unauthorized credits 
                  and ensures you receive exactly what you paid for. 💎
                </p>
              </div>
            </div>
          </div>

          {/* Verification Success Message */}
          {verificationSuccess && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.15) 100%)',
              border: '2px solid rgba(16, 185, 129, 0.5)',
              borderRadius: '16px',
              padding: '20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              animation: 'slideInDown 0.5s ease-out'
            }}>
              <CheckCircle2 className="w-6 h-6 text-green-400" />
              <div>
                <p style={{ color: '#d1fae5', fontWeight: '600', margin: 0, fontSize: '15px' }}>
                  ✅ Payment Verified Successfully!
                </p>
                <p style={{ color: '#a7f3d0', fontSize: '13px', margin: '4px 0 0 0' }}>
                  Your USDx balance has been credited. Refreshing... 💰
                </p>
              </div>
            </div>
          )}

          {/* Payment ID Input Section */}
          <div style={{ position: 'relative' }}>
            <label style={{
              display: 'flex',
              color: '#d1fae5',
              fontWeight: '600',
              marginBottom: '12px',
              fontSize: '15px',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>🔑</span> NowPayments Payment ID
            </label>
            
            <div style={{ display: 'flex', gap: '12px', alignItems: 'stretch' }}>
              <input
                type="text"
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                placeholder="Enter your payment ID (e.g., 1234567890)"
                disabled={verifyLoading}
                style={{
                  flex: 1,
                  background: 'rgba(17, 24, 39, 0.6)',
                  border: '2px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  color: '#ffffff',
                  fontSize: '15px',
                  fontFamily: 'monospace',
                  outline: 'none',
                  transition: 'all 0.3s ease'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = 'rgba(16, 185, 129, 0.6)';
                  e.target.style.boxShadow = '0 0 0 4px rgba(16, 185, 129, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
              />
              
              <button
                onClick={handleVerifyPayment}
                disabled={verifyLoading || !paymentId.trim()}
                style={{
                  background: verifyLoading || !paymentId.trim() 
                    ? 'rgba(107, 114, 128, 0.5)' 
                    : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '16px 32px',
                  color: '#ffffff',
                  fontWeight: '700',
                  fontSize: '15px',
                  cursor: verifyLoading || !paymentId.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  transition: 'all 0.3s ease',
                  boxShadow: verifyLoading || !paymentId.trim() 
                    ? 'none' 
                    : '0 8px 20px rgba(16, 185, 129, 0.3)',
                  minWidth: '160px',
                  justifyContent: 'center'
                }}
                onMouseEnter={(e) => {
                  if (!verifyLoading && paymentId.trim()) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 12px 24px rgba(16, 185, 129, 0.4)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = verifyLoading || !paymentId.trim() 
                    ? 'none' 
                    : '0 8px 20px rgba(16, 185, 129, 0.3)';
                }}
              >
                {verifyLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Verify & Credit
                  </>
                )}
              </button>
            </div>

            {/* Helper Text */}
            <p style={{ 
              color: '#9ca3af', 
              fontSize: '13px', 
              marginTop: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <span>💡</span> 
              Find your Payment ID in the NowPayments confirmation email or invoice page
            </p>
          </div>
        </div>

        {/* Activity Tabs - PREMIUM BANKING DESIGN */}
        <div style={{
          background: 'rgba(30, 41, 59, 0.6)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(71, 85, 105, 0.3)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            display: 'flex',
            gap: '12px',
            marginBottom: '32px',
            borderBottom: '2px solid rgba(71, 85, 105, 0.3)',
            paddingBottom: '20px'
          }}>
            <button
              onClick={() => setActiveTab("transactions")}
              style={{
                padding: '12px 24px',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: '15px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: activeTab === "transactions" 
                  ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                  : 'rgba(71, 85, 105, 0.3)',
                color: activeTab === "transactions" ? '#ffffff' : '#94a3b8',
                boxShadow: activeTab === "transactions" 
                  ? '0 4px 12px rgba(59, 130, 246, 0.4)'
                  : 'none'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== "transactions") {
                  e.currentTarget.style.background = 'rgba(71, 85, 105, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== "transactions") {
                  e.currentTarget.style.background = 'rgba(71, 85, 105, 0.3)';
                }
              }}
            >
              Transactions ({transactions.length})
            </button>
            <button
              onClick={() => setActiveTab("withdrawals")}
              style={{
                padding: '12px 24px',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: '15px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: activeTab === "withdrawals" 
                  ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                  : 'rgba(71, 85, 105, 0.3)',
                color: activeTab === "withdrawals" ? '#ffffff' : '#94a3b8',
                boxShadow: activeTab === "withdrawals" 
                  ? '0 4px 12px rgba(59, 130, 246, 0.4)'
                  : 'none'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== "withdrawals") {
                  e.currentTarget.style.background = 'rgba(71, 85, 105, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== "withdrawals") {
                  e.currentTarget.style.background = 'rgba(71, 85, 105, 0.3)';
                }
              }}
            >
              Withdrawals ({withdrawals.length})
            </button>
          </div>

          {/* View Full Ledger Button */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(37, 99, 235, 0.1) 100%)',
            border: '2px solid rgba(59, 130, 246, 0.3)',
            borderRadius: '16px',
            padding: '20px 24px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap'
          }}>
            <div style={{ flex: '1', minWidth: '200px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <FileText style={{ width: '20px', height: '20px', color: '#60a5fa' }} />
                <h3 style={{
                  color: '#ffffff',
                  fontSize: '16px',
                  fontWeight: '700',
                  margin: 0
                }}>
                  Full Transaction Ledger
                </h3>
              </div>
              <p style={{
                color: '#94a3b8',
                fontSize: '13px',
                margin: 0,
                lineHeight: '1.5'
              }}>
                View complete history with invoice IDs, payment IDs, and advanced filtering
              </p>
            </div>
            <button
              onClick={() => router.push('/news/transactions')}
              style={{
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                padding: '14px 28px',
                fontWeight: '700',
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.4)';
              }}
            >
              <FileText style={{ width: '16px', height: '16px' }} />
              View Full Ledger
            </button>
          </div>

          {/* Transactions Tab */}
          {activeTab === "transactions" && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {transactions.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '48px 0',
                  color: '#64748b'
                }}>
                  <Clock style={{ width: '48px', height: '48px', margin: '0 auto 12px', opacity: 0.5 }} />
                  <p style={{ margin: 0, fontSize: '15px' }}>No transactions yet</p>
                </div>
              ) : (
                transactions.map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      background: 'rgba(51, 65, 85, 0.4)',
                      border: '1px solid rgba(71, 85, 105, 0.3)',
                      borderRadius: '16px',
                      padding: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.2s ease',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(51, 65, 85, 0.6)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(51, 65, 85, 0.4)';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div
                        style={{
                          width: '48px',
                          height: '48px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: tx.type.includes("tip") || tx.type.includes("airdrop")
                            ? 'rgba(16, 185, 129, 0.2)'
                            : tx.type.includes("withdrawal") || tx.type.includes("subscription")
                            ? 'rgba(239, 68, 68, 0.2)'
                            : 'rgba(59, 130, 246, 0.2)',
                          color: tx.type.includes("tip") || tx.type.includes("airdrop")
                            ? '#10b981'
                            : tx.type.includes("withdrawal") || tx.type.includes("subscription")
                            ? '#ef4444'
                            : '#3b82f6'
                        }}
                      >
                        {tx.type.includes("tip") || tx.type.includes("airdrop") ? (
                          <TrendingUp style={{ width: '24px', height: '24px' }} />
                        ) : tx.type.includes("withdrawal") || tx.type.includes("subscription") ? (
                          <TrendingDown style={{ width: '24px', height: '24px' }} />
                        ) : (
                          <DollarSign style={{ width: '24px', height: '24px' }} />
                        )}
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ color: '#ffffff', fontWeight: '600', margin: '0 0 4px 0', fontSize: '15px' }}>
                          {tx.description}
                        </p>
                        <p style={{ color: '#94a3b8', fontSize: '13px', margin: '0 0 4px 0' }}>
                          {new Date(tx.created_at).toLocaleString()}
                        </p>
                        {tx.reference_id && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                            <p style={{ 
                              color: '#64748b', 
                              fontSize: '11px', 
                              margin: 0,
                              fontFamily: 'monospace'
                            }}>
                              ID: {tx.reference_id.slice(0, 12)}...
                            </p>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyId(tx.reference_id!);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: '2px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                transition: 'all 0.2s ease'
                              }}
                              title="Copy Payment ID"
                            >
                              {copiedId === tx.reference_id ? (
                                <Check style={{ width: '12px', height: '12px', color: '#10b981' }} />
                              ) : (
                                <Copy style={{ width: '12px', height: '12px', color: '#64748b' }} />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{
                        fontSize: '20px',
                        fontWeight: '800',
                        color: tx.type.toLowerCase().includes("subscription") || tx.type.toLowerCase().includes("withdrawal") 
                          ? '#ef4444' 
                          : tx.amount > 0 ? '#10b981' : '#ef4444',
                        margin: '0 0 4px 0'
                      }}>
                        {tx.type.toLowerCase().includes("subscription") || tx.type.toLowerCase().includes("withdrawal")
                          ? `-$${Math.abs(tx.amount).toFixed(2)}`
                          : tx.amount > 0 ? `+$${Math.abs(tx.amount).toFixed(2)}` : `-$${Math.abs(tx.amount).toFixed(2)}`}
                      </p>
                      <p style={{
                        color: '#64748b',
                        fontSize: '11px',
                        textTransform: 'uppercase',
                        fontWeight: '700',
                        letterSpacing: '0.5px',
                        margin: 0
                      }}>
                        {tx.type}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Withdrawals Tab */}
          {activeTab === "withdrawals" && (
            <div className="space-y-3">
              {withdrawals.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Bitcoin className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No withdrawals yet</p>
                </div>
              ) : (
                withdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="bg-gray-800/50 border border-gray-700/30 rounded-xl p-4 hover:bg-gray-800/70 transition-all"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-white font-medium">
                        ${w.usdx_amount.toFixed(2)} → {w.final_itc_amount.toFixed(8)} ITC
                      </p>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          w.status === "completed"
                            ? "bg-green-500/20 text-green-400"
                            : "bg-yellow-500/20 text-yellow-400"
                        }`}
                      >
                        {w.status}
                      </span>
                    </div>
                    
                    {/* Destination Address */}
                    <div className="mb-2">
                      <p className="text-gray-500 text-xs mb-1">To Address:</p>
                      <p className="text-gray-300 text-sm font-mono">
                        {w.itc_address.slice(0, 20)}...{w.itc_address.slice(-12)}
                      </p>
                    </div>
                    
                    {/* Transaction ID - Proof of Payment */}
                    {w.txid && (
                      <div className="bg-gray-900/50 border border-green-500/20 rounded-lg p-3 mb-2">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-green-400 text-xs font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Blockchain TX ID (Proof of Payment)
                          </p>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(w.txid);
                            }}
                            className="text-gray-400 hover:text-white transition-colors"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="text-gray-300 text-xs font-mono break-all mb-2">
                          {w.txid}
                        </p>
                        <a
                          href={`https://explorer.interchained.org/tx/${w.txid}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 text-xs hover:underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          View on Interchained Explorer
                        </a>
                      </div>
                    )}
                    
                    <p className="text-gray-500 text-xs">
                      {new Date(w.created_at).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Top-Up Modal - PREMIUM BANKING DESIGN */}
        {showTopUpModal && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
              border: '2px solid rgba(59, 130, 246, 0.3)',
              borderRadius: '24px',
              padding: '32px',
              maxWidth: '480px',
              width: '100%',
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255,255,255,0.05) inset'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '16px'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  borderRadius: '12px',
                  padding: '10px',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)'
                }}>
                  <ArrowDownToLine style={{ width: '24px', height: '24px', color: '#ffffff' }} />
                </div>
                <h2 style={{
                  fontSize: '26px',
                  fontWeight: '800',
                  color: '#ffffff',
                  margin: 0
                }}>
                  Top Up USDx
                </h2>
              </div>
              <p style={{
                color: '#94a3b8',
                marginBottom: '20px',
                fontSize: '15px',
                lineHeight: '1.5'
              }}>
                Add USDx to your wallet by paying with cryptocurrency. Simple 1:1 pricing for deposits.
              </p>
              
              {/* Crystal Clear 1:1 Pricing Display */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.12) 0%, rgba(101, 163, 13, 0.08) 100%)',
                border: '2px solid rgba(132, 204, 22, 0.4)',
                borderRadius: '16px',
                padding: '20px',
                marginBottom: '20px',
                textAlign: 'center',
                backdropFilter: 'blur(10px)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* Glow Effect */}
                <div style={{
                  position: 'absolute',
                  top: '-50%',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: '200px',
                  height: '200px',
                  background: 'radial-gradient(circle, rgba(132, 204, 22, 0.2) 0%, transparent 70%)',
                  borderRadius: '50%',
                  filter: 'blur(40px)',
                  pointerEvents: 'none'
                }} />
                
                <div style={{ position: 'relative' }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'rgba(132, 204, 22, 0.15)',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    marginBottom: '12px'
                  }}>
                    <DollarSign style={{ width: '16px', height: '16px', color: '#FFD700' }} />
                    <span style={{
                      color: '#FFD700',
                      fontSize: '12px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      DEPOSIT PRICING
                    </span>
                  </div>
                  
                  <div style={{
                    fontSize: '42px',
                    fontWeight: '900',
                    color: '#ffffff',
                    marginBottom: '8px',
                    textShadow: '0 0 30px rgba(132, 204, 22, 0.4)',
                    letterSpacing: '-1px'
                  }}>
                    $1 USD = 1 USDx
                  </div>
                  
                  <p style={{
                    color: '#a3e635',
                    fontSize: '14px',
                    fontWeight: '600',
                    margin: 0,
                    lineHeight: '1.4'
                  }}>
                    Simple, transparent, and fair. Pay $5, get 5 USDx. Pay $100, get 100 USDx.
                  </p>
                  
                  <div style={{
                    marginTop: '16px',
                    paddingTop: '16px',
                    borderTop: '1px solid rgba(132, 204, 22, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}>
                    <Info style={{ width: '14px', height: '14px', color: '#FFD700' }} />
                    <span style={{
                      color: '#FFD700',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      Minimum $5 • Maximum $10,000 • Instant credit after verification
                    </span>
                  </div>
                </div>
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{
                  display: 'block',
                  color: '#cbd5e1',
                  marginBottom: '10px',
                  fontWeight: '600',
                  fontSize: '14px'
                }}>
                  Amount (USD)
                </label>
                <input
                  type="number"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  placeholder="5.00"
                  min="5"
                  max="10000"
                  step="0.01"
                  style={{
                    width: '100%',
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: '600',
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#3b82f6';
                    e.target.style.boxShadow = '0 0 0 4px rgba(59, 130, 246, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
                {topUpAmount && parseFloat(topUpAmount) > 0 && (
                  <p style={{
                    marginTop: '8px',
                    color: '#FFD700',
                    fontSize: '14px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <DollarSign style={{ width: '14px', height: '14px' }} />
                    You'll receive {parseFloat(topUpAmount).toFixed(2)} USDx
                  </p>
                )}
              </div>

              <div style={{ marginBottom: '28px' }}>
                <label style={{
                  display: 'block',
                  color: '#cbd5e1',
                  marginBottom: '10px',
                  fontWeight: '600',
                  fontSize: '14px'
                }}>
                  Pay with
                </label>
                <select
                  value={topUpCurrency}
                  onChange={(e) => setTopUpCurrency(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '15px',
                    fontWeight: '600',
                    outline: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#3b82f6';
                    e.target.style.boxShadow = '0 0 0 4px rgba(59, 130, 246, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                    e.target.style.boxShadow = 'none';
                  }}
                >
                  <option value="usdtbsc">USDT (BSC)</option>
                  <option value="usdttrc20">USDT (TRC20)</option>
                  <option value="btc">Bitcoin</option>
                  <option value="eth">Ethereum</option>
                  <option value="ltc">Litecoin</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => setShowTopUpModal(false)}
                  disabled={topUpLoading}
                  style={{
                    flex: 1,
                    background: 'rgba(51, 65, 85, 0.6)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    color: '#ffffff',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '15px',
                    cursor: topUpLoading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                    opacity: topUpLoading ? 0.5 : 1
                  }}
                  onMouseEnter={(e) => {
                    if (!topUpLoading) {
                      e.currentTarget.style.background = 'rgba(51, 65, 85, 0.8)';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(51, 65, 85, 0.6)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleTopUp}
                  disabled={topUpLoading}
                  style={{
                    flex: 1,
                    background: topUpLoading 
                      ? 'rgba(59, 130, 246, 0.5)'
                      : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    border: 'none',
                    color: '#ffffff',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '15px',
                    cursor: topUpLoading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                    boxShadow: topUpLoading ? 'none' : '0 6px 16px rgba(59, 130, 246, 0.4)'
                  }}
                  onMouseEnter={(e) => {
                    if (!topUpLoading) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(59, 130, 246, 0.5)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = topUpLoading ? 'none' : '0 6px 16px rgba(59, 130, 246, 0.4)';
                  }}
                >
                  {topUpLoading ? (
                    <Loader2 style={{ width: '20px', height: '20px' }} className="animate-spin" />
                  ) : (
                    <>
                      <DollarSign style={{ width: '20px', height: '20px' }} />
                      Continue to Payment
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Withdraw Modal - PREMIUM BANKING DESIGN WITH PAGINATION */}
        {showWithdrawModal && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
              border: '2px solid rgba(168, 85, 247, 0.3)',
              borderRadius: '24px',
              padding: '32px',
              maxWidth: '480px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255,255,255,0.05) inset'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                    borderRadius: '12px',
                    padding: '10px',
                    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.4)'
                  }}>
                    <ArrowUpFromLine style={{ width: '24px', height: '24px', color: '#ffffff' }} />
                  </div>
                  <h2 style={{
                    fontSize: '26px',
                    fontWeight: '800',
                    color: '#ffffff',
                    margin: 0
                  }}>
                    Withdraw to ITC
                  </h2>
                </div>
                
                {/* Page Indicator */}
                <div style={{
                  display: 'flex',
                  gap: '6px',
                  alignItems: 'center'
                }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: withdrawPage === 1 ? '#a855f7' : 'rgba(168, 85, 247, 0.3)',
                    transition: 'all 0.3s ease'
                  }}></div>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: withdrawPage === 2 ? '#a855f7' : 'rgba(168, 85, 247, 0.3)',
                    transition: 'all 0.3s ease'
                  }}></div>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: withdrawPage === 3 ? '#a855f7' : 'rgba(168, 85, 247, 0.3)',
                    transition: 'all 0.3s ease'
                  }}></div>
                </div>
              </div>
              <p style={{
                color: '#94a3b8',
                marginBottom: '20px',
                fontSize: '15px',
                lineHeight: '1.5'
              }}>
                {withdrawPage === 1 ? 'Review current OTC rates and market transparency' : withdrawPage === 2 ? 'Enter withdrawal details' : 'Review breakdown and confirm with 2FA'}
              </p>
              
              {/* Swipeable Content Area */}
              <div {...swipeHandlers}>
              
              {/* PAGE 1: OTC RATE INFORMATION */}
              {withdrawPage === 1 && (
                <>
              {/* Market Maker OTC Rate Display */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(5, 150, 105, 0.05) 100%)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '16px',
                padding: '16px',
                marginBottom: '20px',
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <Bitcoin style={{ width: '18px', height: '18px', color: '#10b981' }} />
                    <h4 style={{
                      margin: 0,
                      color: '#10b981',
                      fontSize: '14px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      ITC/USDx OTC Rate
                    </h4>
                  </div>
                  <div style={{
                    background: 'rgba(16, 185, 129, 0.15)',
                    borderRadius: '6px',
                    padding: '4px 10px'
                  }}>
                    <span style={{
                      color: '#10b981',
                      fontSize: '11px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      LIVE
                    </span>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px'
                }}>
                  {/* BID Side */}
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(5, 150, 105, 0.08) 100%)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: '10px',
                    padding: '12px',
                    position: 'relative' as 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      position: 'absolute' as 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '2px',
                      background: 'linear-gradient(90deg, #10b981 0%, transparent 100%)'
                    }}></div>
                    <div style={{ marginBottom: '8px' }}>
                      <div style={{
                        color: '#6ee7b7',
                        fontSize: '10px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '0.8px',
                        marginBottom: '4px'
                      }}>
                        BID (YOU RECEIVE)
                      </div>
                      <div style={{
                        color: '#10b981',
                        fontSize: '20px',
                        fontWeight: '800',
                        fontFamily: 'monospace',
                        textShadow: '0 0 20px rgba(16, 185, 129, 0.3)'
                      }}>
                        {otcRate ? otcRate.itc_per_usdx.toFixed(2) : '--'} ITC
                      </div>
                    </div>
                    <div style={{
                      borderTop: '1px solid rgba(16, 185, 129, 0.2)',
                      paddingTop: '8px'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <span style={{
                          color: '#6ee7b7',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}>
                          Per 1 USDx
                        </span>
                        <span style={{
                          color: '#10b981',
                          fontSize: '13px',
                          fontWeight: '700',
                          fontFamily: 'monospace'
                        }}>
                          {otcRate ? otcRate.itc_per_usdx.toFixed(2) : '--'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ASK Side */}
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(220, 38, 38, 0.08) 100%)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '10px',
                    padding: '12px',
                    position: 'relative' as 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      position: 'absolute' as 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '2px',
                      background: 'linear-gradient(90deg, #ef4444 0%, transparent 100%)'
                    }}></div>
                    <div style={{ marginBottom: '8px' }}>
                      <div style={{
                        color: '#fca5a5',
                        fontSize: '10px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '0.8px',
                        marginBottom: '4px'
                      }}>
                        ASK (YOU PAY)
                      </div>
                      <div style={{
                        color: '#ef4444',
                        fontSize: '20px',
                        fontWeight: '800',
                        fontFamily: 'monospace',
                        textShadow: '0 0 20px rgba(239, 68, 68, 0.3)'
                      }}>
                        ${otcRate ? otcRate.usdx_per_itc.toFixed(2) : '--'}
                      </div>
                    </div>
                    <div style={{
                      borderTop: '1px solid rgba(239, 68, 68, 0.2)',
                      paddingTop: '8px'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <span style={{
                          color: '#fca5a5',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}>
                          Per 1 ITC
                        </span>
                        <span style={{
                          color: '#ef4444',
                          fontSize: '13px',
                          fontWeight: '700',
                          fontFamily: 'monospace'
                        }}>
                          ${otcRate ? otcRate.usdx_per_itc.toFixed(2) : '--'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Spread Info */}
                <div style={{
                  marginTop: '12px',
                  padding: '10px',
                  background: 'rgba(15, 23, 42, 0.5)',
                  borderRadius: '8px',
                  border: '1px solid rgba(71, 85, 105, 0.3)'
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      Spread
                    </span>
                    <span style={{
                      color: '#cbd5e1',
                      fontSize: '12px',
                      fontWeight: '700',
                      fontFamily: 'monospace'
                    }}>
                      0% (No Fee)
                    </span>
                  </div>
                </div>
                
                {/* 🔍 TRANSPARENCY FIELDS - Show OTC backing data */}
                {otcRate && (otcRate.itc_reserve !== undefined || otcRate.usdx_supply !== undefined) && (
                  <div style={{
                    marginTop: '16px',
                    padding: '12px',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(59, 130, 246, 0.1))',
                    borderRadius: '10px',
                    border: '1px solid rgba(16, 185, 129, 0.3)'
                  }}>
                    <div style={{
                      color: '#10b981',
                      fontSize: '11px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      marginBottom: '10px',
                      letterSpacing: '0.5px'
                    }}>
                      🔍 OTC System Transparency
                    </div>
                    
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '8px'
                    }}>
                      {otcRate.itc_reserve !== undefined && (
                        <div style={{
                          padding: '8px',
                          background: 'rgba(59, 130, 246, 0.1)',
                          borderRadius: '6px',
                          border: '1px solid rgba(59, 130, 246, 0.2)'
                        }}>
                          <div style={{
                            color: '#94a3b8',
                            fontSize: '10px',
                            fontWeight: '600',
                            marginBottom: '4px'
                          }}>
                            ITC Reserve
                          </div>
                          <div style={{
                            color: '#60a5fa',
                            fontSize: '14px',
                            fontWeight: '700',
                            fontFamily: 'monospace'
                          }}>
                            {otcRate.itc_reserve.toLocaleString()} ITC
                          </div>
                        </div>
                      )}
                      
                      {otcRate.usdx_supply !== undefined && (
                        <div style={{
                          padding: '8px',
                          background: 'rgba(16, 185, 129, 0.1)',
                          borderRadius: '6px',
                          border: '1px solid rgba(16, 185, 129, 0.2)'
                        }}>
                          <div style={{
                            color: '#94a3b8',
                            fontSize: '10px',
                            fontWeight: '600',
                            marginBottom: '4px'
                          }}>
                            USDx Supply
                          </div>
                          <div style={{
                            color: '#10b981',
                            fontSize: '14px',
                            fontWeight: '700',
                            fontFamily: 'monospace'
                          }}>
                            ${otcRate.usdx_supply.toLocaleString()}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div style={{
                      marginTop: '8px',
                      padding: '6px 8px',
                      background: 'rgba(139, 92, 246, 0.1)',
                      borderRadius: '6px',
                      border: '1px solid rgba(139, 92, 246, 0.2)'
                    }}>
                      <div style={{
                        color: '#a78bfa',
                        fontSize: '10px',
                        fontWeight: '600',
                        textAlign: 'center'
                      }}>
                        💡 Live rate auto-calculated from real wallet balances
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <div style={{
                background: 'rgba(59, 130, 246, 0.12)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '12px',
                padding: '14px',
                marginBottom: '24px',
                display: 'flex',
                gap: '10px'
              }}>
                <Info style={{ width: '20px', height: '20px', color: '#60a5fa', marginTop: '2px', flexShrink: 0 }} />
                <p style={{
                  color: '#bfdbfe',
                  fontSize: '13px',
                  margin: 0,
                  lineHeight: '1.5'
                }}>
                  Withdrawals are processed immediately via blockchain transaction with zero spread.
                </p>
              </div>
              </>
              )}

              {/* PAGE 2: WITHDRAWAL FORM */}
              {withdrawPage === 2 && (
                <>
              <div style={{ marginBottom: '20px' }}>
                <label style={{
                  display: 'block',
                  color: '#cbd5e1',
                  marginBottom: '10px',
                  fontWeight: '600',
                  fontSize: '14px'
                }}>
                  Amount (USDx)
                </label>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="10.00"
                  min="10"
                  max={balance?.available || 0}
                  step="0.01"
                  style={{
                    width: '100%',
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: '600',
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#a855f7';
                    e.target.style.boxShadow = '0 0 0 4px rgba(168, 85, 247, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
                {withdrawAmountNum > 0 && (
                  <p style={{
                    color: '#94a3b8',
                    fontSize: '13px',
                    marginTop: '8px',
                    fontWeight: '600'
                  }}>
                    ≈ {estimatedITC.toFixed(2)} ITC
                  </p>
                )}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{
                  display: 'block',
                  color: '#cbd5e1',
                  marginBottom: '10px',
                  fontWeight: '600',
                  fontSize: '14px'
                }}>
                  ITC Wallet Address
                </label>
                <input
                  type="text"
                  value={withdrawAddress}
                  onChange={(e) => setWithdrawAddress(e.target.value)}
                  placeholder="itc1q..."
                  style={{
                    width: '100%',
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '14px',
                    fontFamily: 'monospace',
                    fontWeight: '500',
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#a855f7';
                    e.target.style.boxShadow = '0 0 0 4px rgba(168, 85, 247, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
              </>
              )}

              {/* PAGE 3: BREAKDOWN INVOICE + 2FA */}
              {withdrawPage === 3 && withdrawBreakdown && (
                <>
              {/* Withdrawal Breakdown Invoice */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.08) 0%, rgba(147, 51, 234, 0.05) 100%)',
                border: '2px solid rgba(168, 85, 247, 0.3)',
                borderRadius: '16px',
                padding: '24px',
                marginBottom: '24px',
                backdropFilter: 'blur(10px)'
              }}>
                <h3 style={{
                  margin: '0 0 16px 0',
                  color: '#a855f7',
                  fontSize: '16px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Withdrawal Breakdown
                </h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(148, 163, 184, 0.2)' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>USDx Requested:</span>
                    <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: '700' }}>${withdrawBreakdown.usdx_requested.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>Processing Fee:</span>
                    <span style={{ color: '#f87171', fontSize: '14px', fontWeight: '600' }}>-${withdrawBreakdown.processing_fee.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(148, 163, 184, 0.2)' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>USDx After Fee:</span>
                    <span style={{ color: '#10b981', fontSize: '14px', fontWeight: '700' }}>${withdrawBreakdown.usdx_after_fee.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>OTC Rate:</span>
                    <span style={{ color: '#60a5fa', fontSize: '14px', fontWeight: '600' }}>${withdrawBreakdown.otc_rate.toFixed(6)} / ITC</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(148, 163, 184, 0.2)' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>Gross ITC Amount:</span>
                    <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: '700' }}>{withdrawBreakdown.gross_itc_amount.toFixed(2)} ITC</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>Revenue Share ({withdrawBreakdown.revenue_share_percent}% burned):</span>
                    <span style={{ color: '#f59e0b', fontSize: '14px', fontWeight: '600' }}>-{withdrawBreakdown.revenue_share_itc.toFixed(2)} ITC</span>
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingTop: '12px',
                    marginTop: '12px',
                    borderTop: '2px solid rgba(168, 85, 247, 0.4)',
                    background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.15) 0%, rgba(147, 51, 234, 0.1) 100%)',
                    borderRadius: '8px',
                    padding: '12px'
                  }}>
                    <span style={{ color: '#a855f7', fontSize: '16px', fontWeight: '700' }}>Final ITC Received:</span>
                    <span style={{ color: '#a855f7', fontSize: '18px', fontWeight: '800' }}>{withdrawBreakdown.final_itc_received.toFixed(2)} ITC</span>
                  </div>
                </div>
              </div>

              {/* 2FA Code Input */}
              <div style={{ marginBottom: '28px' }}>
                <label style={{
                  display: 'block',
                  color: '#cbd5e1',
                  marginBottom: '10px',
                  fontWeight: '600',
                  fontSize: '14px'
                }}>
                  🔐 2FA Code (if enabled)
                </label>
                <input
                  type="text"
                  value={withdraw2FA}
                  onChange={(e) => setWithdraw2FA(e.target.value)}
                  placeholder="000000"
                  maxLength={6}
                  style={{
                    width: '100%',
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '18px',
                    fontFamily: 'monospace',
                    fontWeight: '600',
                    letterSpacing: '4px',
                    textAlign: 'center',
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#a855f7';
                    e.target.style.boxShadow = '0 0 0 4px rgba(168, 85, 247, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
                <p style={{
                  color: '#64748b',
                  fontSize: '12px',
                  marginTop: '8px',
                  margin: '8px 0 0 0'
                }}>
                  Fresh 2FA code - Enter your 6-digit authenticator code to confirm withdrawal
                </p>
              </div>
              </>
              )}
              
              </div>
              {/* End Swipeable Content Area */}

              {/* PAGINATION BUTTONS */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => {
                    if (withdrawPage === 1) {
                      setShowWithdrawModal(false);
                      setWithdrawPage(1); // Reset on close
                      setWithdrawBreakdown(null);
                      setWithdraw2FA("");
                    } else if (withdrawPage === 2) {
                      setWithdrawPage(1); // Back to info
                    } else if (withdrawPage === 3) {
                      setWithdrawPage(2); // Back to form
                      setWithdraw2FA(""); // Clear 2FA when going back
                    }
                  }}
                  disabled={withdrawLoading}
                  style={{
                    flex: 1,
                    background: 'rgba(51, 65, 85, 0.6)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    color: '#ffffff',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '15px',
                    cursor: withdrawLoading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                    opacity: withdrawLoading ? 0.5 : 1
                  }}
                  onMouseEnter={(e) => {
                    if (!withdrawLoading) {
                      e.currentTarget.style.background = 'rgba(51, 65, 85, 0.8)';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(51, 65, 85, 0.6)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {withdrawPage === 1 ? 'Cancel' : 'Back'}
                </button>
                <button
                  onClick={() => {
                    if (withdrawPage === 1) {
                      setWithdrawPage(2); // Go to form page
                    } else if (withdrawPage === 2) {
                      handleApproveWithdrawal(); // Calculate breakdown and go to page 3
                    } else if (withdrawPage === 3) {
                      handleWithdraw(); // Submit withdrawal
                    }
                  }}
                  disabled={withdrawLoading}
                  style={{
                    flex: 1,
                    background: withdrawLoading 
                      ? 'rgba(168, 85, 247, 0.5)'
                      : 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                    border: 'none',
                    color: '#ffffff',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '15px',
                    cursor: withdrawLoading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                    boxShadow: withdrawLoading ? 'none' : '0 6px 16px rgba(168, 85, 247, 0.4)'
                  }}
                  onMouseEnter={(e) => {
                    if (!withdrawLoading) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(168, 85, 247, 0.5)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = withdrawLoading ? 'none' : '0 6px 16px rgba(168, 85, 247, 0.4)';
                  }}
                >
                  {withdrawLoading ? (
                    <Loader2 style={{ width: '20px', height: '20px' }} className="animate-spin" />
                  ) : withdrawPage === 1 ? (
                    <>
                      Next →
                    </>
                  ) : withdrawPage === 2 ? (
                    <>
                      ✓ Approve
                    </>
                  ) : (
                    <>
                      <Bitcoin style={{ width: '20px', height: '20px' }} />
                      Process Withdrawal
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Withdrawal Success Modal - Receipt Style */}
        {withdrawSuccess && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.90)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
            overflow: 'auto'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
              border: '2px solid rgba(16, 185, 129, 0.4)',
              borderRadius: '24px',
              padding: '40px',
              maxWidth: '600px',
              width: '100%',
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255,255,255,0.05) inset',
              textAlign: 'center',
              maxHeight: '90vh',
              overflow: 'auto'
            }}>
              {/* Success Icon */}
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.1) 100%)',
                border: '3px solid rgba(16, 185, 129, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                boxShadow: '0 0 30px rgba(16, 185, 129, 0.3)'
              }}>
                <CheckCircle2 style={{ width: '48px', height: '48px', color: '#10b981' }} />
              </div>

              <h2 style={{
                fontSize: '28px',
                fontWeight: '800',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '12px'
              }}>
                Withdrawal Successful! 🎉
              </h2>
              
              <p style={{
                color: '#94a3b8',
                fontSize: '15px',
                marginBottom: '28px',
                lineHeight: '1.5'
              }}>
                Your ITC has been sent to the blockchain
              </p>

              {/* Withdrawal Receipt/Invoice - Detailed Breakdown */}
              {withdrawSuccess.breakdown ? (
                <div style={{
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  borderRadius: '16px',
                  padding: '24px',
                  marginBottom: '24px',
                  textAlign: 'left'
                }}>
                  {/* Receipt Header */}
                  <div style={{
                    borderBottom: '2px solid rgba(16, 185, 129, 0.2)',
                    paddingBottom: '16px',
                    marginBottom: '16px',
                    textAlign: 'center'
                  }}>
                    <FileText style={{ width: '32px', height: '32px', color: '#10b981', margin: '0 auto 8px' }} />
                    <p style={{ color: '#10b981', fontSize: '14px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', margin: 0 }}>
                      Withdrawal Receipt
                    </p>
                  </div>

                  {/* Breakdown Items */}
                  <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>USDx Requested</span>
                    <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: '600', fontFamily: 'monospace' }}>
                      ${withdrawSuccess.breakdown.usdx_requested.toFixed(2)}
                    </span>
                  </div>

                  <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>Processing Fee</span>
                    <span style={{ color: '#ef4444', fontSize: '14px', fontWeight: '600', fontFamily: 'monospace' }}>
                      -${withdrawSuccess.breakdown.processing_fee.toFixed(2)}
                    </span>
                  </div>

                  <div style={{
                    borderTop: '1px dashed rgba(148, 163, 184, 0.2)',
                    borderBottom: '1px dashed rgba(148, 163, 184, 0.2)',
                    padding: '12px 0',
                    marginBottom: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ color: '#6ee7b7', fontSize: '14px', fontWeight: '600' }}>USDx After Fee</span>
                    <span style={{ color: '#6ee7b7', fontSize: '14px', fontWeight: '700', fontFamily: 'monospace' }}>
                      ${withdrawSuccess.breakdown.usdx_after_fee.toFixed(2)}
                    </span>
                  </div>

                  <div style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#94a3b8', fontSize: '13px' }}>OTC Exchange Rate</span>
                    <span style={{ color: '#a78bfa', fontSize: '13px', fontWeight: '600', fontFamily: 'monospace' }}>
                      {withdrawSuccess.breakdown.otc_rate.toFixed(8)} ITC/USDx
                    </span>
                  </div>

                  <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>Gross ITC Amount</span>
                    <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: '600', fontFamily: 'monospace' }}>
                      {withdrawSuccess.breakdown.gross_itc_amount.toFixed(8)} ITC
                    </span>
                  </div>

                  <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px' }}>
                      Revenue Share ({withdrawSuccess.breakdown.revenue_share_percent.toFixed(1)}%)
                    </span>
                    <span style={{ color: '#f59e0b', fontSize: '14px', fontWeight: '600', fontFamily: 'monospace' }}>
                      -{withdrawSuccess.breakdown.revenue_share_itc.toFixed(8)} ITC
                    </span>
                  </div>

                  {/* Final Amount - Highlighted */}
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.1) 100%)',
                    border: '2px solid rgba(16, 185, 129, 0.4)',
                    borderRadius: '12px',
                    padding: '16px',
                    marginTop: '20px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#10b981', fontSize: '16px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Final ITC Received
                      </span>
                      <span style={{ color: '#10b981', fontSize: '24px', fontWeight: '900', fontFamily: 'monospace' }}>
                        {withdrawSuccess.breakdown.final_itc_received.toFixed(8)} ITC
                      </span>
                    </div>
                  </div>

                  {/* Transaction Details */}
                  <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid rgba(148, 163, 184, 0.2)' }}>
                    <div style={{ marginBottom: '12px' }}>
                      <p style={{ color: '#6ee7b7', fontSize: '11px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Recipient Address
                      </p>
                      <p style={{ 
                        color: '#ffffff', 
                        fontSize: '12px', 
                        margin: 0, 
                        fontFamily: 'monospace',
                        wordBreak: 'break-all',
                        background: 'rgba(0,0,0,0.3)',
                        padding: '8px 12px',
                        borderRadius: '8px'
                      }}>
                        {withdrawSuccess.itc_address}
                      </p>
                    </div>

                    <div>
                      <p style={{ color: '#6ee7b7', fontSize: '11px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Transaction ID
                      </p>
                      <p style={{ 
                        color: '#ffffff', 
                        fontSize: '12px', 
                        margin: 0, 
                        fontFamily: 'monospace',
                        wordBreak: 'break-all',
                        background: 'rgba(0,0,0,0.3)',
                        padding: '8px 12px',
                        borderRadius: '8px'
                      }}>
                        {withdrawSuccess.txid}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Legacy format - simple display */
                <div style={{
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  borderRadius: '16px',
                  padding: '24px',
                  marginBottom: '24px',
                  textAlign: 'left'
                }}>
                  <div style={{ marginBottom: '16px' }}>
                    <p style={{ color: '#6ee7b7', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Amount Sent
                    </p>
                    <p style={{ color: '#10b981', fontSize: '24px', fontWeight: '800', margin: 0, fontFamily: 'monospace' }}>
                      {(withdrawSuccess.itc_amount || 0).toFixed(2)} ITC
                    </p>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <p style={{ color: '#6ee7b7', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Recipient Address
                    </p>
                    <p style={{ 
                      color: '#ffffff', 
                      fontSize: '13px', 
                      margin: 0, 
                      fontFamily: 'monospace',
                      wordBreak: 'break-all',
                      background: 'rgba(0,0,0,0.3)',
                      padding: '8px 12px',
                      borderRadius: '8px'
                    }}>
                      {withdrawSuccess.itc_address}
                    </p>
                  </div>

                  <div>
                    <p style={{ color: '#6ee7b7', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Transaction ID
                    </p>
                    <p style={{ 
                      color: '#ffffff', 
                      fontSize: '13px', 
                      margin: 0, 
                      fontFamily: 'monospace',
                      wordBreak: 'break-all',
                      background: 'rgba(0,0,0,0.3)',
                      padding: '8px 12px',
                      borderRadius: '8px'
                    }}>
                      {withdrawSuccess.txid}
                    </p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <a
                  href={`https://explorer.interchained.org/tx/${withdrawSuccess.txid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: 1,
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    border: 'none',
                    color: '#ffffff',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '15px',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 6px 16px rgba(59, 130, 246, 0.4)',
                    cursor: 'pointer'
                  }}
                >
                  View on Explorer →
                </a>
                <button
                  onClick={() => {
                    setWithdrawSuccess(null);
                    fetchWalletData();  // Refresh balance
                  }}
                  style={{
                    flex: 1,
                    background: 'rgba(51, 65, 85, 0.6)',
                    border: '2px solid rgba(71, 85, 105, 0.5)',
                    color: '#ffffff',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '15px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Subscription Success Modal */}
        {showSubscriptionSuccess && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gradient-to-br from-amber-500/20 via-orange-500/20 to-amber-600/20 border border-amber-500/30 rounded-2xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="text-center">
                <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-12 h-12 text-amber-400" />
                </div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent mb-3">
                  Welcome to Premium+! 🎉
                </h2>
                <p className="text-gray-300 mb-6">
                  Your subscription is now active. Enjoy 1.5x earnings, enhanced Oracle AI, and exclusive perks!
                </p>
                <button
                  onClick={() => setShowSubscriptionSuccess(false)}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-black font-semibold px-6 py-3 rounded-lg transition-all"
                >
                  Get Started
                </button>
              </div>
            </div>
          </div>
        )}

      {/* EPIC Bloomberg Terminal Modal */}
      <NewsEpicModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        type={modalState.type}
        title={modalState.title}
        message={modalState.message}
        details={modalState.details}
      />
      </div>
    </div>
  );
}
