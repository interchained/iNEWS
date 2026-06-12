/**
 * Exchange Configuration for iNEWS Exchange Explorer
 * Contains all 64 supported exchanges with trading URL templates
 */

export interface ExchangeConfig {
  id: string;
  name: string;
  baseUrl: string;
  tradeUrlTemplate: string;
  logo?: string;
  description?: string;
}

export const EXCHANGE_CONFIG: Record<string, ExchangeConfig> = {
  ascendex: {
    id: 'ascendex',
    name: 'AscendEX',
    baseUrl: 'https://ascendex.com',
    tradeUrlTemplate: 'https://ascendex.com/en/cashtrade-spottrading/usdt/{coin}',
    description: 'Global digital asset trading platform'
  },
  bequant: {
    id: 'bequant',
    name: 'Bequant',
    baseUrl: 'https://bequant.io',
    tradeUrlTemplate: 'https://bequant.io/{coin}-to-usdt',
    description: 'Prime brokerage for digital assets'
  },
  bigone: {
    id: 'bigone',
    name: 'BigONE',
    baseUrl: 'https://big.one',
    tradeUrlTemplate: 'https://bigone.com/en/trade/{COIN}-USDT',
    description: 'Secure digital asset exchange'
  },
  binanceus: {
    id: 'binanceus',
    name: 'Binance US',
    baseUrl: 'https://www.binance.us',
    tradeUrlTemplate: 'https://www.binance.us/spot-trade/{coin}_usdt',
    description: 'Leading US cryptocurrency exchange'
  },
  bingx: {
    id: 'bingx',
    name: 'BingX',
    baseUrl: 'https://bingx.com',
    tradeUrlTemplate: 'https://bingx.com/en/spot/{COIN}USDT',
    description: 'Social trading exchange'
  },
  bitfinex: {
    id: 'bitfinex',
    name: 'Bitfinex',
    baseUrl: 'https://www.bitfinex.com',
    tradeUrlTemplate: 'https://trading.bitfinex.com/t/{COIN}:USD?type=exchange',
    description: 'Advanced trading platform'
  },
  bitflyer: {
    id: 'bitflyer',
    name: 'bitFlyer',
    baseUrl: 'https://bitflyer.com',
    tradeUrlTemplate: 'https://bitflyer.com/en-us/bitcoin-chart',
    description: 'Licensed crypto exchange'
  },
  bitget: {
    id: 'bitget',
    name: 'Bitget',
    baseUrl: 'https://www.bitget.com',
    tradeUrlTemplate: 'https://www.bitget.com/spot/{COIN}USDT',
    description: 'Crypto derivatives exchange'
  },
  bithumb: {
    id: 'bithumb',
    name: 'Bithumb',
    baseUrl: 'https://www.bithumb.com',
    tradeUrlTemplate: 'https://www.bithumb.com/react/trade/order/{COIN}-USDT',
    description: 'Korean crypto exchange'
  },
  bitmart: {
    id: 'bitmart',
    name: 'BitMart',
    baseUrl: 'https://www.bitmart.com',
    tradeUrlTemplate: 'https://www.bitmart.com/trade/{COIN}_USDT?type=spot',
    description: 'Premier global trading platform'
  },
  bitmex: {
    id: 'bitmex',
    name: 'BitMEX',
    baseUrl: 'https://www.bitmex.com',
    tradeUrlTemplate: 'https://www.bitmex.com/app/trade/X{COIN}_USDT',
    description: 'Crypto derivatives platform'
  },
  bitopro: {
    id: 'bitopro',
    name: 'BitoPro',
    baseUrl: 'https://www.bitopro.com',
    tradeUrlTemplate: 'https://www.bitopro.com/ns/trading?componentName=charts',
    description: 'Taiwan crypto exchange'
  },
  bitrue: {
    id: 'bitrue',
    name: 'Bitrue',
    baseUrl: 'https://www.bitrue.com',
    tradeUrlTemplate: 'https://www.bitrue.com/trade/{coin}_usdt',
    description: 'Digital asset exchange'
  },
  bitso: {
    id: 'bitso',
    name: 'Bitso',
    baseUrl: 'https://bitso.com',
    tradeUrlTemplate: 'https://bitso.com/prices/{coin}',
    description: 'Latin America crypto platform'
  },
  bitstamp: {
    id: 'bitstamp',
    name: 'Bitstamp',
    baseUrl: 'https://www.bitstamp.net',
    tradeUrlTemplate: 'https://www.bitstamp.net/markets/{coin}/usd/',
    description: 'Longest-running exchange'
  },
  blockchaincom: {
    id: 'blockchaincom',
    name: 'Blockchain.com',
    baseUrl: 'https://www.blockchain.com',
    tradeUrlTemplate: 'https://exchange.blockchain.com/trade/{COIN}-USD',
    description: 'Trusted crypto platform'
  },
  btcmarkets: {
    id: 'btcmarkets',
    name: 'BTC Markets',
    baseUrl: 'https://www.btcmarkets.net',
    tradeUrlTemplate: 'https://app.btcmarkets.net/buy-sell?market={COIN}-USDT',
    description: 'Australian crypto exchange'
  },
  btcturk: {
    id: 'btcturk',
    name: 'BTCTurk',
    baseUrl: 'https://www.btcturk.com',
    tradeUrlTemplate: 'https://kripto.btcturk.com/basit/al-sat/{COIN}_USDT',
    description: 'Turkish crypto exchange'
  },
  cex: {
    id: 'cex',
    name: 'CEX.IO',
    baseUrl: 'https://cex.io',
    tradeUrlTemplate: 'https://cex.io/buysell#{COIN}-USD',
    description: 'Established crypto exchange'
  },
  coinbase: {
    id: 'coinbase',
    name: 'Coinbase',
    baseUrl: 'https://www.coinbase.com',
    tradeUrlTemplate: 'https://www.coinbase.com/price/{coinname}',
    description: 'Leading US crypto platform'
  },
  coinbaseadvanced: {
    id: 'coinbaseadvanced',
    name: 'Coinbase Advanced',
    baseUrl: 'https://www.coinbase.com/advanced-trade',
    tradeUrlTemplate: 'https://www.coinbase.com/advanced-trade/spot/{COIN}-USDT',
    description: 'Advanced trading interface'
  },
  coinbaseexchange: {
    id: 'coinbaseexchange',
    name: 'Coinbase Exchange',
    baseUrl: 'https://exchange.coinbase.com',
    tradeUrlTemplate: 'https://www.coinbase.com/price/{coinname}',
    description: 'Coinbase pro trading'
  },
  coincatch: {
    id: 'coincatch',
    name: 'CoinCatch',
    baseUrl: 'https://www.coincatch.com',
    tradeUrlTemplate: 'https://www.coincatch.com/en/spot/{COIN}USDT',
    description: 'Global crypto exchange'
  },
  coinex: {
    id: 'coinex',
    name: 'CoinEx',
    baseUrl: 'https://www.coinex.com',
    tradeUrlTemplate: 'https://www.coinex.com/en/exchange/{coin}-usdt',
    description: 'Global cryptocurrency exchange'
  },
  coinmetro: {
    id: 'coinmetro',
    name: 'CoinMetro',
    baseUrl: 'https://coinmetro.com',
    tradeUrlTemplate: 'https://go.coinmetro.com/exchange/{coin}-usdt',
    description: 'European crypto platform'
  },
  coinsph: {
    id: 'coinsph',
    name: 'Coins.ph',
    baseUrl: 'https://coins.ph',
    tradeUrlTemplate: 'https://www.coins.ph/en-ph/trade/{COIN}/USDT',
    description: 'Philippine crypto platform'
  },
  cryptocom: {
    id: 'cryptocom',
    name: 'Crypto.com',
    baseUrl: 'https://crypto.com',
    tradeUrlTemplate: 'https://crypto.com/us/price/{coinname}',
    description: 'World-class crypto platform'
  },
  cryptomus: {
    id: 'cryptomus',
    name: 'Cryptomus',
    baseUrl: 'https://cryptomus.com',
    tradeUrlTemplate: 'https://cryptomus.com/exchange/trading/{COIN}_USDT',
    description: 'Crypto payment gateway'
  },
  delta: {
    id: 'delta',
    name: 'Delta Exchange',
    baseUrl: 'https://www.delta.exchange',
    tradeUrlTemplate: 'https://global.delta.exchange/app/spot/trade/{COIN}/{COIN}_USDT',
    description: 'Crypto derivatives exchange'
  },
  deribit: {
    id: 'deribit',
    name: 'Deribit',
    baseUrl: 'https://www.deribit.com',
    tradeUrlTemplate: 'https://www.deribit.com/spot/{COIN}_USDT',
    description: 'BTC options and futures'
  },
  digifinex: {
    id: 'digifinex',
    name: 'DigiFinex',
    baseUrl: 'https://www.digifinex.com',
    tradeUrlTemplate: 'https://www.digifinex.com/en-ww/trade/USDT/{COIN}?tradeKind=spot',
    description: 'Digital assets exchange'
  },
  exmo: {
    id: 'exmo',
    name: 'EXMO',
    baseUrl: 'https://exmo.com',
    tradeUrlTemplate: 'https://exmo.com/trade/pro/{COIN}_USDT',
    description: 'Crypto trading platform'
  },
  fmfwio: {
    id: 'fmfwio',
    name: 'FMFW.io',
    baseUrl: 'https://fmfw.io',
    tradeUrlTemplate: 'https://fmfw.io/{coin}-to-usdt',
    description: 'Digital asset exchange'
  },
  foxbit: {
    id: 'foxbit',
    name: 'Foxbit',
    baseUrl: 'https://foxbit.com.br',
    tradeUrlTemplate: 'https://foxbit.com.br/grafico-bitcoin/',
    description: 'Brazilian crypto exchange'
  },
  gate: {
    id: 'gate',
    name: 'Gate.io',
    baseUrl: 'https://www.gate.io',
    tradeUrlTemplate: 'https://www.gate.com/trade/{COIN}_USDT',
    description: 'Comprehensive crypto platform'
  },
  gateio: {
    id: 'gateio',
    name: 'Gate.io',
    baseUrl: 'https://www.gate.io',
    tradeUrlTemplate: 'https://www.gate.com/trade/{COIN}_USDT',
    description: 'Comprehensive crypto platform'
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    baseUrl: 'https://www.gemini.com',
    tradeUrlTemplate: 'https://exchange.gemini.com/trade/{COIN}USDT',
    description: 'Regulated crypto exchange'
  },
  hashkey: {
    id: 'hashkey',
    name: 'HashKey',
    baseUrl: 'https://www.hashkey.com',
    tradeUrlTemplate: 'https://www.hashkey.com/en-US/spot/{COIN}_USDT',
    description: 'Licensed digital asset exchange'
  },
  hitbtc: {
    id: 'hitbtc',
    name: 'HitBTC',
    baseUrl: 'https://hitbtc.com',
    tradeUrlTemplate: 'https://hitbtc.com/{coin}-to-usdt',
    description: 'Advanced trading platform'
  },
  hollaex: {
    id: 'hollaex',
    name: 'HollaEx',
    baseUrl: 'https://hollaex.com',
    tradeUrlTemplate: 'https://pro.hollaex.com/trade/{coin}-usdt',
    description: 'White-label exchange'
  },
  independentreserve: {
    id: 'independentreserve',
    name: 'Independent Reserve',
    baseUrl: 'https://www.independentreserve.com',
    tradeUrlTemplate: 'https://www.independentreserve.com/market#x{coin}',
    description: 'Australian crypto exchange'
  },
  indodax: {
    id: 'indodax',
    name: 'Indodax',
    baseUrl: 'https://indodax.com',
    tradeUrlTemplate: 'https://indodax.com/market/{COIN}USDT',
    description: 'Indonesian crypto exchange'
  },
  kraken: {
    id: 'kraken',
    name: 'Kraken',
    baseUrl: 'https://www.kraken.com',
    tradeUrlTemplate: 'https://pro.kraken.com/app/trade/{coin}-usd',
    description: 'Trusted crypto exchange'
  },
  kucoin: {
    id: 'kucoin',
    name: 'KuCoin',
    baseUrl: 'https://www.kucoin.com',
    tradeUrlTemplate: 'https://www.kucoin.com/trade/{COIN}-USDT',
    description: 'People\'s exchange'
  },
  latoken: {
    id: 'latoken',
    name: 'LATOKEN',
    baseUrl: 'https://latoken.com',
    tradeUrlTemplate: 'https://latoken.com/exchange/{COIN}_USDT',
    description: 'Global crypto exchange'
  },
  lbank: {
    id: 'lbank',
    name: 'LBank',
    baseUrl: 'https://www.lbank.com',
    tradeUrlTemplate: 'https://www.lbank.com/trade/{coin}_usdt',
    description: 'Innovative digital asset exchange'
  },
  luno: {
    id: 'luno',
    name: 'Luno',
    baseUrl: 'https://www.luno.com',
    tradeUrlTemplate: 'https://www.luno.com/trade/markets/{COIN}USDT',
    description: 'Safe and easy crypto'
  },
  mexc: {
    id: 'mexc',
    name: 'MEXC',
    baseUrl: 'https://www.mexc.com',
    tradeUrlTemplate: 'https://www.mexc.com/exchange/{COIN}_USDT',
    description: 'Global crypto exchange'
  },
  myokx: {
    id: 'myokx',
    name: 'OKX',
    baseUrl: 'https://www.okx.com',
    tradeUrlTemplate: 'https://www.okx.com/trade-spot/{coin}-usdt',
    description: 'World-leading crypto platform'
  },
  ndax: {
    id: 'ndax',
    name: 'NDAX',
    baseUrl: 'https://ndax.io',
    tradeUrlTemplate: 'https://ndax.io/en/prices/{coinname}',
    description: 'Canadian crypto platform'
  },
  novadax: {
    id: 'novadax',
    name: 'NovaDAX',
    baseUrl: 'https://www.novadax.com',
    tradeUrlTemplate: 'https://www.novadax.com.br/product/orderbook?pair={COIN}_USDT',
    description: 'Brazilian crypto exchange'
  },
  oceanex: {
    id: 'oceanex',
    name: 'OceanEx',
    baseUrl: 'https://oceanex.pro',
    tradeUrlTemplate: 'https://oceanex.pro/en/trades/{coin}usdt',
    description: 'AI-powered exchange'
  },
  okx: {
    id: 'okx',
    name: 'OKX',
    baseUrl: 'https://www.okx.com',
    tradeUrlTemplate: 'https://www.okx.com/en-us/trade-spot/{coin}-usdt',
    description: 'Leading crypto exchange'
  },
  okxus: {
    id: 'okxus',
    name: 'OKX US',
    baseUrl: 'https://www.okx.com',
    tradeUrlTemplate: 'https://www.okx.com/en-us/trade-spot/{coin}-usdt',
    description: 'OKX US trading platform'
  },
  p2b: {
    id: 'p2b',
    name: 'P2B',
    baseUrl: 'https://p2b.io',
    tradeUrlTemplate: 'https://p2pb2b.com/trade/{COIN}_USDT/',
    description: 'P2P crypto exchange'
  },
  phemex: {
    id: 'phemex',
    name: 'Phemex',
    baseUrl: 'https://phemex.com',
    tradeUrlTemplate: 'https://phemex.com/trade/{COIN}-USDT',
    description: 'Crypto derivatives platform'
  },
  poloniex: {
    id: 'poloniex',
    name: 'Poloniex',
    baseUrl: 'https://poloniex.com',
    tradeUrlTemplate: 'https://www.poloniex.com/trade/{COIN}_USDT',
    description: 'Trusted crypto exchange'
  },
  probit: {
    id: 'probit',
    name: 'ProBit',
    baseUrl: 'https://www.probit.com',
    tradeUrlTemplate: 'https://www.probit.com/en-us/app/exchange/{COIN}-USDT',
    description: 'Global crypto exchange'
  },
  toobit: {
    id: 'toobit',
    name: 'Toobit',
    baseUrl: 'https://www.toobit.com',
    tradeUrlTemplate: 'https://www.toobit.com/en-US/spot/{COIN}_USDT',
    description: 'Innovative trading platform'
  },
  upbit: {
    id: 'upbit',
    name: 'Upbit',
    baseUrl: 'https://upbit.com',
    tradeUrlTemplate: 'https://upbit.com/exchange?code=CRIX.UPBIT.USDT-{COIN}',
    description: 'Korean crypto exchange'
  },
  whitebit: {
    id: 'whitebit',
    name: 'WhiteBIT',
    baseUrl: 'https://whitebit.com',
    tradeUrlTemplate: 'https://whitebit.com/trade/{COIN}-USDT?type=spot&tab=open-orders',
    description: 'European crypto exchange'
  },
  xt: {
    id: 'xt',
    name: 'XT.COM',
    baseUrl: 'https://www.xt.com',
    tradeUrlTemplate: 'https://www.xt.com/en/trade/{coin}_usdt',
    description: 'World-leading crypto exchange'
  },
  yobit: {
    id: 'yobit',
    name: 'YoBit',
    baseUrl: 'https://yobit.net',
    tradeUrlTemplate: 'https://yobit.net/en/trade/{COIN}/USDT',
    description: 'Russian crypto exchange'
  },
  zonda: {
    id: 'zonda',
    name: 'Zonda',
    baseUrl: 'https://zonda.exchange',
    tradeUrlTemplate: 'https://zondacrypto.com/en/exchange-rate/{coinname}-price-usdc',
    description: 'European crypto platform'
  },
  
  // ITC/WITC Partner Exchanges
  bitstorage: {
    id: 'bitstorage',
    name: 'Bitstorage',
    baseUrl: 'https://bitstorage.finance',
    tradeUrlTemplate: 'https://bitstorage.finance/exchange/ITC_USDT',
    description: 'ITC native exchange'
  },
  'dex-trade': {
    id: 'dex-trade',
    name: 'Dex-Trade',
    baseUrl: 'https://dex-trade.com',
    tradeUrlTemplate: 'https://dex-trade.com/spot/trading/ITCUSDT',
    description: 'ITC native trading platform'
  },
  vindax: {
    id: 'vindax',
    name: 'Vindax',
    baseUrl: 'https://vindax.com',
    tradeUrlTemplate: 'https://vindax.com/exchange-base.html?coin={COIN}&base=USDT',
    description: 'ITC native exchange'
  },
  gamexchange: {
    id: 'gamexchange',
    name: 'GameXchange',
    baseUrl: 'https://app.gamexchange.org',
    tradeUrlTemplate: 'https://app.gamexchange.org/ITC-USDX',
    description: 'ITC/USDX gaming exchange'
  },
  exbitron: {
    id: 'exbitron',
    name: 'Exbitron',
    baseUrl: 'https://exbitron.com',
    tradeUrlTemplate: 'https://exbitron.com/trading/witcusdt',
    description: 'WITC wrapped exchange'
  },
  indoex: {
    id: 'indoex',
    name: 'Indoex',
    baseUrl: 'https://indoex.io',
    tradeUrlTemplate: 'https://indoex.io/trade/WITC_USDT',
    description: 'WITC wrapped trading platform'
  },
  bitgoget: {
    id: 'bitgoget',
    name: 'BitGoGet',
    baseUrl: 'https://bitgoget.com',
    tradeUrlTemplate: 'https://bitgoget.com/spot/WITCUSDT',
    description: 'WITC wrapped exchange'
  }
};

// All exchange IDs for iteration
export const ALL_EXCHANGES = Object.keys(EXCHANGE_CONFIG);

// Coin name mapping for exchanges that use full names
const COIN_NAME_MAP: Record<string, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  BNB: 'bnb',
  SOL: 'solana',
  XRP: 'ripple',
  ADA: 'cardano',
  DOGE: 'dogecoin',
  TRX: 'tron',
  LINK: 'chainlink',
  MATIC: 'polygon',
  AVAX: 'avalanche',
  DOT: 'polkadot',
  SHIB: 'shiba-inu',
  LTC: 'litecoin',
  UNI: 'uniswap',
  ATOM: 'cosmos',
  XLM: 'stellar',
  ETC: 'ethereum-classic',
  FIL: 'filecoin',
  NEAR: 'near-protocol',
  ITC: 'interchained',
  WITC: 'wrapped-itc'
};

/**
 * Generate trading URL for a specific exchange and coin pair
 */
export function getTradeUrl(exchangeId: string, coinSymbol: string): string {
  const exchange = EXCHANGE_CONFIG[exchangeId];
  if (!exchange) return '#';
  
  const template = exchange.tradeUrlTemplate;
  const coin = coinSymbol.replace('/USDT', '').replace('/USD', '');
  
  // Replace placeholders with appropriate format
  return template
    .replace('{COIN}', coin.toUpperCase())
    .replace('{coin}', coin.toLowerCase())
    .replace('{coinname}', COIN_NAME_MAP[coin.toUpperCase()] || coin.toLowerCase());
}

/**
 * Get exchange by ID
 */
export function getExchange(id: string): ExchangeConfig | null {
  return EXCHANGE_CONFIG[id] || null;
}

/**
 * Search exchanges by name
 */
export function searchExchanges(query: string): ExchangeConfig[] {
  const lowerQuery = query.toLowerCase();
  return ALL_EXCHANGES
    .map(id => EXCHANGE_CONFIG[id])
    .filter(ex => 
      ex.name.toLowerCase().includes(lowerQuery) ||
      ex.id.toLowerCase().includes(lowerQuery)
    );
}

/**
 * Get exchange logo URL (using exchange favicon or fallback)
 */
export function getExchangeLogo(exchangeId: string): string {
  const exchange = EXCHANGE_CONFIG[exchangeId];
  if (!exchange) return '';
  
  // Try to get favicon from base URL
  return `${exchange.baseUrl}/favicon.ico`;
}
