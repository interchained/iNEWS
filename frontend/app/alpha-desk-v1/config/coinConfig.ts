/**
 * Comprehensive coin configuration for iNEWS explorer
 * Supports 50 top USDT trading pairs
 */

export interface CoinConfig {
  name: string;
  symbol: string;
  color: string;
  description: string;
}

export const COIN_CONFIG: Record<string, CoinConfig> = {
  // Top 10
  BTC: { name: 'Bitcoin', symbol: 'BTC', color: '#f7931a', description: 'Digital Gold' },
  ETH: { name: 'Ethereum', symbol: 'ETH', color: '#627eea', description: 'Smart Contract Platform' },
  BNB: { name: 'BNB', symbol: 'BNB', color: '#f3ba2f', description: 'Binance Ecosystem' },
  SOL: { name: 'Solana', symbol: 'SOL', color: '#14f195', description: 'High-Performance Blockchain' },
  XRP: { name: 'Ripple', symbol: 'XRP', color: '#23292f', description: 'Cross-Border Payments' },
  ADA: { name: 'Cardano', symbol: 'ADA', color: '#0033ad', description: 'Proof-of-Stake Platform' },
  DOGE: { name: 'Dogecoin', symbol: 'DOGE', color: '#c2a633', description: 'Original Meme Coin' },
  TRX: { name: 'TRON', symbol: 'TRX', color: '#eb0029', description: 'Decentralized Entertainment' },
  LINK: { name: 'Chainlink', symbol: 'LINK', color: '#2a5ada', description: 'Oracle Network' },
  MATIC: { name: 'Polygon', symbol: 'MATIC', color: '#8247e5', description: 'Ethereum Scaling' },
  
  // 11-20
  AVAX: { name: 'Avalanche', symbol: 'AVAX', color: '#e84142', description: 'Fast Smart Contracts' },
  DOT: { name: 'Polkadot', symbol: 'DOT', color: '#e6007a', description: 'Multi-Chain Protocol' },
  SHIB: { name: 'Shiba Inu', symbol: 'SHIB', color: '#ffa409', description: 'Meme Coin Ecosystem' },
  LTC: { name: 'Litecoin', symbol: 'LTC', color: '#345d9d', description: 'Silver to Bitcoin Gold' },
  UNI: { name: 'Uniswap', symbol: 'UNI', color: '#ff007a', description: 'DEX Protocol' },
  ATOM: { name: 'Cosmos', symbol: 'ATOM', color: '#2e3148', description: 'Internet of Blockchains' },
  XLM: { name: 'Stellar', symbol: 'XLM', color: '#14b6e7', description: 'Financial Infrastructure' },
  ETC: { name: 'Ethereum Classic', symbol: 'ETC', color: '#328332', description: 'Original Ethereum Chain' },
  FIL: { name: 'Filecoin', symbol: 'FIL', color: '#0090ff', description: 'Decentralized Storage' },
  NEAR: { name: 'NEAR Protocol', symbol: 'NEAR', color: '#00c08b', description: 'User-Friendly Blockchain' },
  
  // 21-30
  APT: { name: 'Aptos', symbol: 'APT', color: '#00f5a0', description: 'Layer 1 Blockchain' },
  ARB: { name: 'Arbitrum', symbol: 'ARB', color: '#28a0f0', description: 'Ethereum L2 Scaling' },
  OP: { name: 'Optimism', symbol: 'OP', color: '#ff0420', description: 'Optimistic Rollup' },
  HBAR: { name: 'Hedera', symbol: 'HBAR', color: '#000000', description: 'Hashgraph Consensus' },
  VET: { name: 'VeChain', symbol: 'VET', color: '#15bdff', description: 'Supply Chain Platform' },
  GRT: { name: 'The Graph', symbol: 'GRT', color: '#6747ed', description: 'Indexing Protocol' },
  ALGO: { name: 'Algorand', symbol: 'ALGO', color: '#000000', description: 'Pure Proof-of-Stake' },
  SAND: { name: 'The Sandbox', symbol: 'SAND', color: '#00adef', description: 'Virtual World' },
  MANA: { name: 'Decentraland', symbol: 'MANA', color: '#ff2d55', description: 'Virtual Reality Platform' },
  AXS: { name: 'Axie Infinity', symbol: 'AXS', color: '#0055d5', description: 'Gaming Metaverse' },
  
  // 31-40
  AAVE: { name: 'Aave', symbol: 'AAVE', color: '#b6509e', description: 'DeFi Lending Protocol' },
  XTZ: { name: 'Tezos', symbol: 'XTZ', color: '#2c7df7', description: 'Self-Amending Blockchain' },
  EGLD: { name: 'MultiversX', symbol: 'EGLD', color: '#000000', description: 'Internet-Scale Blockchain' },
  EOS: { name: 'EOS', symbol: 'EOS', color: '#000000', description: 'Delegated Proof-of-Stake' },
  ICP: { name: 'Internet Computer', symbol: 'ICP', color: '#29abe2', description: 'Decentralized Cloud' },
  FTM: { name: 'Fantom', symbol: 'FTM', color: '#1969ff', description: 'DAG Smart Contract Platform' },
  THETA: { name: 'Theta Network', symbol: 'THETA', color: '#2ab8e6', description: 'Video Streaming' },
  XMR: { name: 'Monero', symbol: 'XMR', color: '#ff6600', description: 'Privacy Coin' },
  FLOW: { name: 'Flow', symbol: 'FLOW', color: '#00ef8b', description: 'NFT & Gaming Platform' },
  ZEC: { name: 'Zcash', symbol: 'ZEC', color: '#ecb244', description: 'Privacy-Focused Cryptocurrency' },
  
  // 41-50
  CAKE: { name: 'PancakeSwap', symbol: 'CAKE', color: '#d1884f', description: 'BSC DEX' },
  ENJ: { name: 'Enjin Coin', symbol: 'ENJ', color: '#7866d5', description: 'Gaming NFT Platform' },
  CHZ: { name: 'Chiliz', symbol: 'CHZ', color: '#cd0124', description: 'Sports & Entertainment' },
  RUNE: { name: 'THORChain', symbol: 'RUNE', color: '#00ccff', description: 'Cross-Chain Liquidity' },
  ZIL: { name: 'Zilliqa', symbol: 'ZIL', color: '#49c1bf', description: 'Sharding Platform' },
  BAT: { name: 'Basic Attention Token', symbol: 'BAT', color: '#ff5000', description: 'Digital Advertising' },
  COMP: { name: 'Compound', symbol: 'COMP', color: '#00d395', description: 'DeFi Lending' },
  SNX: { name: 'Synthetix', symbol: 'SNX', color: '#00d1ff', description: 'Synthetic Assets' },
  MKR: { name: 'Maker', symbol: 'MKR', color: '#1aab9b', description: 'DAI Stablecoin Governance' },
  CRV: { name: 'Curve DAO Token', symbol: 'CRV', color: '#ff0000', description: 'Stablecoin Exchange' },
  
  // Interchained Ecosystem (51-52)
  ITC: { name: 'Interchained', symbol: 'ITC', color: '#00D46A', description: 'Native Interchained Coin' },
  WITC: { name: 'Wrapped ITC', symbol: 'WITC', color: '#00a0d4', description: 'Wrapped ITC on BSC' },
};

// Helper to get coin key for data access (e.g., 'BTC' -> 'btc_usdt')
export const getCoinDataKey = (symbol: string): string => {
  return `${symbol.toLowerCase()}_usdt`;
};

// Helper to get coin slug for URLs (e.g., 'BTC' -> 'btc')
export const getCoinSlug = (symbol: string): string => {
  return symbol.toLowerCase();
};

// List of all available coins
export const ALL_COINS = Object.keys(COIN_CONFIG);

// Check if a coin is supported
export const isCoinSupported = (symbol: string): boolean => {
  return symbol.toUpperCase() in COIN_CONFIG;
};
