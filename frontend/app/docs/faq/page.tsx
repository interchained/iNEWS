"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  HelpCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Server,
  Coins,
  Network,
  Zap,
  Shield,
  TrendingUp,
  Users,
  Wallet,
  Clock,
  Award,
  DollarSign,
  Cpu,
  Globe,
  Lock,
  RefreshCw,
  ArrowRightLeft,
} from "lucide-react";

const AnimatedPatternBackground = dynamic(
  () => import("../../components/AnimatedPatternBackground"),
  { ssr: false },
);
const MobileBottomNav = dynamic(() => import("../../components/MobileBottomNav"), {
  ssr: false,
});
const Footer = dynamic(() => import("../../components/Footer"), { ssr: false });

interface FAQItem {
  question: string;
  answer: string;
  icon?: any;
}

interface FAQSection {
  title: string;
  icon: any;
  gradient: string;
  faqs: FAQItem[];
}

export default function FAQPage() {
  const [mounted, setMounted] = useState(false);
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  useEffect(() => {
    setMounted(true);
    
    // Detect theme from HTML element
    const checkTheme = () => {
      const htmlElement = document.documentElement;
      const theme = htmlElement.getAttribute('data-theme') || 'dark';
      setIsDarkTheme(theme === 'dark');
    };
    
    checkTheme();
    
    // Watch for theme changes
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class']
    });
    
    return () => observer.disconnect();
  }, []);

  const toggleItem = (key: string) => {
    setOpenItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const faqSections: FAQSection[] = [
    {
      title: "Getting Started",
      icon: Zap,
      gradient: "from-yellow-500/10 to-orange-500/10",
      faqs: [
        {
          question: "What is Interchained?",
          answer: "Interchained (ITC) is a Bitcoin-inspired blockchain with fast sub-minute blocks, CPU-friendly mining (Yespower PoW), and native token support (ITSL). It combines Bitcoin's proven security model with modern features like adaptive difficulty (DGW-Nova), emission sharding for miners/node operators/governance, and on-chain token issuance without sidechains or external VMs.",
          icon: Globe,
        },
        {
          question: "What can I do with Interchained?",
          answer: "You can mine ITC with your CPU, run a node to earn rewards through INOP, create and trade native tokens (ITSL), participate in on-chain governance, trade on DEXs and CEXs, or use WITC (wrapped ITC) on Binance Smart Chain for DeFi applications. The ecosystem supports payments, NFTs, stablecoins, and tokenized assets.",
          icon: Wallet,
        },
        {
          question: "How is Interchained different from Bitcoin?",
          answer: "While Bitcoin uses SHA-256 ASIC mining and ~10-minute blocks, Interchained uses CPU-friendly Yespower PoW with sub-minute block targets. ITC has a fixed main supply of 1.1M coins plus a small tail emission (0.103 ITC/block) for perpetual security incentives. It also includes native token support (ITSL), emission sharding for node operators and governance, and per-block difficulty retargeting (DGW-Nova) for stability.",
          icon: TrendingUp,
        },
        {
          question: "Where can I get ITC?",
          answer: "You can mine ITC with your CPU using the official mining software, earn it by running a node through INOP (Interchained Node Operators Protocol), or buy it on supported exchanges like Dex-Trade, Exbitron, GameXchange, Vindax, PancakeSwap (as WITC), Indoex, and BitGoGet. Check the Market Intel widget for current prices.",
          icon: DollarSign,
        },
      ],
    },
    {
      title: "INOP - Node Operations",
      icon: Server,
      gradient: "from-blue-500/10 to-purple-500/10",
      faqs: [
        {
          question: "What is INOP?",
          answer: "INOP (Interchained Node Operators Protocol) is a reward system for running Interchained full nodes. By keeping your node online with high uptime, you earn IGP (Interchained Genesis Points) that get converted to ITC payouts every 24 hours from a shared reward pool. Think of it like getting paid to help secure and decentralize the network.",
          icon: Server,
        },
        {
          question: "How do I start earning with INOP?",
          answer: "First, set up an Interchained full node following the Node Setup guide. Register your node on this platform with your ITC wallet address. Keep your node running 24/7 with good uptime. Your node gets checked every 30 seconds - if it's online, you earn IGP. After 24 hours, your IGP gets converted to ITC from the daily reward pool based on your percentage of total network IGP.",
          icon: Award,
        },
        {
          question: "What are IGP points?",
          answer: "IGP (Interchained Genesis Points) are your work score. Every 30 seconds your node is online and working, you earn base IGP (~1 IGP/hour). Subscribers get bonus multipliers (up to 900%). High uptime (90%+) earns you an uptime bonus. If you refer friends, you automatically get 10% of their IGP as a referral bonus. IGP resets every 24 hours after payouts, but your lifetime total is tracked.",
          icon: TrendingUp,
        },
        {
          question: "How are rewards calculated?",
          answer: "Your daily ITC payout = (Your IGP / Total Network IGP) × Daily Pool Amount. For example: if you earned 100 IGP and the network earned 1,000 IGP total, you get 10% of the daily pool. If the pool has 500 ITC, you receive 50 ITC. The more IGP you earn compared to others, the bigger your share!",
          icon: DollarSign,
        },
        {
          question: "What are subscription tiers?",
          answer: "Premium subscriptions boost your IGP earnings: BASIC tier gives +5% points, PRO gives +300%, and ELITE gives +900%! Subscribers also get daily airdrops (claimable with 2FA), increased node limits, and priority support. Payments are made in cryptocurrency via NowPayments. Even small boosts compound over time!",
          icon: Award,
        },
        {
          question: "How does the referral system work?",
          answer: "When you invite someone using your unique invite code, you automatically earn 10% of whatever IGP they earn - forever! This is passive income on top of your own node earnings. Both you and your referrals must have active premium subscriptions for the bonus to apply. The more friends you refer, the more you earn!",
          icon: Users,
        },
        {
          question: "What are node requirements?",
          answer: "You need a server or VPS running the Interchained full node software with good internet connectivity. Minimum specs: 2 CPU cores, 4GB RAM, 50GB storage. The node must be publicly accessible for P2P health checks every 30 seconds. Check the Node Setup docs for detailed installation instructions for Windows and Linux.",
          icon: Cpu,
        },
        {
          question: "How do I claim my rewards?",
          answer: "ITC rewards are automatically sent to your registered wallet address every 24 hours. No manual claiming needed for regular INOP payouts! Premium subscribers also get daily airdrops that require 2FA verification - these generate a PSBT (Partially Signed Bitcoin Transaction) that you can broadcast using your wallet.",
          icon: Wallet,
        },
      ],
    },
    {
      title: "ITC - Blockchain & Token",
      icon: Coins,
      gradient: "from-green-500/10 to-emerald-500/10",
      faqs: [
        {
          question: "What is ITC's total supply?",
          answer: "ITC has a fixed main emission of 1,100,000 coins, plus a small perpetual tail emission of 0.10301990 ITC per block (approximately 6 ITC per day at ~1-minute block targets). This tail emission prevents a security cliff after main emission completes, ensuring miners and node operators have incentives to secure the network indefinitely.",
          icon: Coins,
        },
        {
          question: "How fast are ITC transactions?",
          answer: "Interchained targets sub-minute block times (under ~1 minute) with DGW-Nova per-block difficulty retargeting for stable intervals. This means your transactions confirm much faster than Bitcoin's ~10 minutes, making ITC practical for commerce and everyday payments while maintaining security through Proof-of-Work consensus.",
          icon: Zap,
        },
        {
          question: "What is Yespower mining?",
          answer: "Yespower is a CPU-friendly, ASIC-resistant Proof-of-Work algorithm that democratizes mining. Unlike Bitcoin's SHA-256 which requires expensive ASIC hardware, anyone with a regular computer can mine ITC. This increases decentralization by allowing more people worldwide to participate in securing the network and earning block rewards.",
          icon: Cpu,
        },
        {
          question: "What is emission sharding?",
          answer: "Block rewards are split three ways: Miners get the majority share for Proof-of-Work security, Node Operators get a fixed share through INOP for running full nodes with high uptime, and a Governance Pool receives funds for community-controlled development, tooling, integrations, and ecosystem growth. These percentages are protocol-defined and adjustable via governance.",
          icon: RefreshCw,
        },
        {
          question: "What is ITSL?",
          answer: "ITSL (Interchained Token Subsystem Layer) enables issuing and managing tokens directly on-chain without sidechains or external VMs. It supports fungible tokens (like stablecoins), semi-fungible tokens, and NFTs. Operations are signed, validated peer-to-peer, and recorded in blocks with deterministic verification, replay protection, and optional governance fees for ecosystem funding.",
          icon: Network,
        },
        {
          question: "What can I build with ITSL?",
          answer: "ITSL supports diverse use cases: Stablecoins and wrapped assets for DeFi, in-game items and loyalty points for gaming, governance tokens with on-chain voting, tokenized physical goods with provenance tracking, NFTs for art and collectibles, and custom fungible tokens for any application. All secured by the same Proof-of-Work consensus as base ITC.",
          icon: Globe,
        },
        {
          question: "How does ITC governance work?",
          answer: "ITC uses on-chain proposals and voting funded by the governance pool. Community members can propose client work, security audits, ecosystem integrations, and development initiatives. Approved proposals receive funding directly on-chain with auditable milestones. This keeps development transparent, community-controlled, and aligned with network health.",
          icon: Users,
        },
        {
          question: "What is DGW-Nova difficulty adjustment?",
          answer: "Dark Gravity Wave Nova (DGW-Nova) is an advanced per-block difficulty retargeting algorithm designed for fast block times. It includes graceful decay, rolling medians, and asymmetric clamps to maintain stability under rapid hash rate changes. This prevents difficulty swings and keeps block production steady around the ~1-minute target.",
          icon: Shield,
        },
      ],
    },
    {
      title: "WITC - Wrapped ITC on BSC",
      icon: ArrowRightLeft,
      gradient: "from-purple-500/10 to-pink-500/10",
      faqs: [
        {
          question: "What is WITC?",
          answer: "WITC (Wrapped Interchained) is ITC tokenized on Binance Smart Chain (BSC) as a BEP-20 token. It allows ITC holders to access DeFi applications, DEXs, and yield farming on BSC while maintaining 1:1 value with native ITC. Contract address: 0x0EA8139E83D2cC6AE304eE808c2FDeb8eDB5DeD1",
          icon: ArrowRightLeft,
        },
        {
          question: "Why use WITC instead of ITC?",
          answer: "WITC enables DeFi functionality on Binance Smart Chain including trading on PancakeSwap, providing liquidity in AMM pools, yield farming, and using ITC as collateral in lending protocols. BSC transactions are faster and cheaper than some other networks, making WITC ideal for frequent DeFi interactions while native ITC remains optimal for holding and node operations.",
          icon: TrendingUp,
        },
        {
          question: "How do I get WITC?",
          answer: "You can buy WITC directly on PancakeSwap (Binance Smart Chain DEX) by connecting your BSC-compatible wallet like MetaMask or Trust Wallet. Trade BNB or BUSD for WITC. Always verify the contract address (0x0EA8139E83D2cC6AE304eE808c2FDeb8eDB5DeD1) before trading to ensure you're getting legitimate WITC tokens.",
          icon: Wallet,
        },
        {
          question: "Can I convert between ITC and WITC?",
          answer: "Yes! You can wrap native ITC to WITC or unwrap WITC back to native ITC through the official bridge/wrapping service. Visit wallet.interchained.org/wrap.html to access the wrapping interface. The process locks your ITC and mints equivalent WITC (or burns WITC and releases ITC), maintaining 1:1 parity between the tokens.",
          icon: RefreshCw,
        },
        {
          question: "Is WITC secure?",
          answer: "WITC is a standard BEP-20 token on Binance Smart Chain, inheriting BSC's security model. The smart contract is verified and auditable on BSCScan. Always use official bridge services at wallet.interchained.org for wrapping/unwrapping. Never share your private keys, and verify contract addresses before any transaction to avoid scams.",
          icon: Lock,
        },
        {
          question: "Where can I trade WITC?",
          answer: "WITC is tradable on PancakeSwap (BSC's largest DEX) with BNB and stablecoin pairs. You can also provide liquidity to WITC pairs to earn trading fees. Check the Market Intel widget on our hub for real-time WITC prices, trading volume, and links to exchanges. Always verify you're on the official PancakeSwap site.",
          icon: Globe,
        },
        {
          question: "What wallets support WITC?",
          answer: "Any BSC-compatible wallet supports WITC including MetaMask, Trust Wallet, SafePal, Binance Wallet, and TokenPocket. Configure your wallet for Binance Smart Chain network, then add WITC as a custom token using the contract address: 0x0EA8139E83D2cC6AE304eE808c2FDeb8eDB5DeD1. Your WITC balance will appear alongside other BEP-20 tokens.",
          icon: Wallet,
        },
        {
          question: "Are there fees for wrapping/unwrapping?",
          answer: "Wrapping and unwrapping typically involves blockchain transaction fees (gas fees) on both the Interchained network and BSC network. The bridge service may also charge a small service fee to maintain operations. Check the official wrapping interface at wallet.interchained.org/wrap.html for current fee schedules before initiating transfers.",
          icon: DollarSign,
        },
      ],
    },
  ];

  return (
    <div 
      className="min-h-screen pb-24 md:pb-8 relative"
      style={{
        background: isDarkTheme ? '#000000' : '#ffffff',
        color: isDarkTheme ? '#ffffff' : '#000000'
      }}
    >
      {mounted && <AnimatedPatternBackground />}

      {/* Header */}
      <div 
        className="sticky top-0 z-50 backdrop-blur-xl border-b border-[#F0B90B]/20"
        style={{
          background: isDarkTheme ? 'rgba(0, 0, 0, 0.8)' : 'rgba(255, 255, 255, 0.8)'
        }}
      >
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="flex items-center gap-2 transition-colors"
              style={{
                color: isDarkTheme ? '#9CA3AF' : '#6B7280'
              }}
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Home</span>
            </Link>
            <div className="flex items-center gap-3">
              <HelpCircle className="w-6 h-6 text-[#F0B90B]" />
              <h1 
                className="text-xl md:text-2xl font-bold"
                style={{
                  color: isDarkTheme ? '#ffffff' : '#000000'
                }}
              >
                Frequently Asked Questions
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#F0B90B]/10 border border-[#F0B90B]/30 rounded-full mb-6">
            <HelpCircle className="w-5 h-5 text-[#F0B90B]" />
            <span className="text-sm font-semibold text-[#F0B90B]">
              Everything You Need to Know
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-[#F0B90B] via-yellow-400 to-[#F0B90B] bg-clip-text text-transparent">
            INOP, ITC & WITC FAQ
          </h2>
          <p 
            className="text-lg md:text-xl max-w-3xl mx-auto"
            style={{
              color: isDarkTheme ? '#9CA3AF' : '#6B7280'
            }}
          >
            Your complete guide to the Interchained ecosystem, node operations, blockchain technology, and wrapped tokens. All questions answered in plain English.
          </p>
        </div>

        {/* FAQ Sections */}
        <div className="space-y-8">
          {faqSections.map((section, sectionIdx) => {
            const SectionIcon = section.icon;
            return (
              <section
                key={sectionIdx}
                className="rounded-2xl p-6 md:p-8"
                style={{
                  background: isDarkTheme 
                    ? 'linear-gradient(to bottom right, rgba(31, 41, 55, 0.5), rgba(0, 0, 0, 1))'
                    : 'linear-gradient(to bottom right, rgba(243, 244, 246, 0.8), rgba(255, 255, 255, 1))',
                  border: isDarkTheme ? '1px solid rgba(31, 41, 55, 1)' : '1px solid rgba(229, 231, 235, 1)'
                }}
              >
                {/* Section Header */}
                <div className="flex items-center gap-3 mb-6">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${section.gradient} flex items-center justify-center`}>
                    <SectionIcon className="w-6 h-6 text-white" />
                  </div>
                  <h3 
                    className="text-2xl md:text-3xl font-bold"
                    style={{ 
                      color: isDarkTheme ? '#ffffff' : '#000000',
                      backgroundColor: isDarkTheme ? '#000000' : '#ffffff'
                    }}
                  >
                    {section.title}
                  </h3>
                </div>

                {/* FAQ Items */}
                <div className="space-y-4">
                  {section.faqs.map((faq, faqIdx) => {
                    const key = `${sectionIdx}-${faqIdx}`;
                    const isOpen = openItems[key];
                    const FaqIcon = faq.icon || HelpCircle;

                    return (
                      <div
                        key={key}
                        className="rounded-xl overflow-hidden transition-all"
                        style={{
                          background: isDarkTheme ? 'rgba(0, 0, 0, 0.5)' : 'rgba(255, 255, 255, 0.6)',
                          border: isDarkTheme ? '1px solid rgba(31, 41, 55, 1)' : '1px solid rgba(229, 231, 235, 1)'
                        }}
                      >
                        {/* Question */}
                        <button
                          onClick={() => toggleItem(key)}
                          className="w-full flex items-center justify-between gap-4 p-4 md:p-6 text-left transition-colors"
                          style={{
                            background: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = isDarkTheme ? 'rgba(31, 41, 55, 0.3)' : 'rgba(243, 244, 246, 0.5)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'transparent';
                          }}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <div className="w-10 h-10 rounded-lg bg-[#F0B90B]/10 flex items-center justify-center flex-shrink-0">
                              <FaqIcon className="w-5 h-5 text-[#F0B90B]" />
                            </div>
                            <h4 
                              className="text-lg font-semibold"
                              style={{ 
                                color: isDarkTheme ? '#ffffff' : '#000000',
                                backgroundColor: isDarkTheme ? '#000000' : '#ffffff'
                              }}
                            >
                              {faq.question}
                            </h4>
                          </div>
                          <div className="flex-shrink-0">
                            {isOpen ? (
                              <ChevronUp className="w-5 h-5" style={{ color: isDarkTheme ? '#9CA3AF' : '#6B7280' }} />
                            ) : (
                              <ChevronDown className="w-5 h-5" style={{ color: isDarkTheme ? '#9CA3AF' : '#6B7280' }} />
                            )}
                          </div>
                        </button>

                        {/* Answer */}
                        {isOpen && (
                          <div className="px-4 md:px-6 pb-4 md:pb-6 pt-0">
                            <div className="pl-12 md:pl-14">
                              <p 
                                className="leading-relaxed"
                                style={{
                                  color: isDarkTheme ? '#D1D5DB' : '#4B5563'
                                }}
                              >
                                {faq.answer}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 bg-gradient-to-br from-[#F0B90B]/10 to-transparent border border-[#F0B90B]/30 rounded-2xl p-8 text-center">
          <h3 className="text-2xl font-bold mb-3 text-[#F0B90B]">Still Have Questions?</h3>
          <p 
            className="mb-6 max-w-2xl mx-auto"
            style={{
              color: isDarkTheme ? '#9CA3AF' : '#6B7280'
            }}
          >
            Our support team is here to help! Get personalized assistance with node setup, rewards, technical issues, or anything else.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/support"
              className="px-6 py-3 bg-gradient-to-r from-[#F0B90B] to-yellow-500 text-black font-bold rounded-xl hover:scale-105 transition-transform"
            >
              Contact Support 🚀
            </Link>
            <Link
              href="/docs/node-setup"
              className="px-6 py-3 font-bold rounded-xl transition-colors border"
              style={{
                background: isDarkTheme ? '#1F2937' : '#F3F4F6',
                color: isDarkTheme ? '#ffffff' : '#000000',
                borderColor: isDarkTheme ? '#374151' : '#D1D5DB'
              }}
            >
              Node Setup Guide 📚
            </Link>
          </div>
        </div>
      </div>

      {mounted && <Footer />}
      
      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
        ⚡ Powered by Interchained
      </div>
      
      {mounted && <MobileBottomNav />}
    </div>
  );
}
