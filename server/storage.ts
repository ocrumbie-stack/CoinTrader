import { 
  type User, 
  type InsertUser,
  type Cryptocurrency,
  type InsertCryptocurrency,
  type Order,
  type InsertOrder,
  type Portfolio,
  type InsertPortfolio,
  type Watchlist,
  type InsertWatchlist,
  type TradingBot,
  type InsertTradingBot,
  type PriceUpdate,
  type OrderBookData,
  type CandlestickData
} from "@shared/schema";
import { randomUUID } from "crypto";
import { calculateTechnicalIndicators } from "./technical-indicators";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(userId: string, balance: string): Promise<void>;

  // Cryptocurrency methods
  getCryptocurrency(symbol: string): Promise<Cryptocurrency | undefined>;
  getAllCryptocurrencies(): Promise<Cryptocurrency[]>;
  updateCryptocurrency(crypto: InsertCryptocurrency): Promise<void>;

  // Order methods
  createOrder(order: InsertOrder & { botId?: string }): Promise<Order>;
  getOrdersByUser(userId: string): Promise<Order[]>;
  getOpenOrders(): Promise<Order[]>;
  updateOrderStatus(orderId: string, status: string, filledAmount?: string): Promise<void>;

  // Portfolio methods
  getPortfolioByUser(userId: string): Promise<Portfolio[]>;
  updatePortfolio(userId: string, symbol: string, amount: string, avgPrice: string): Promise<void>;

  // Watchlist methods
  getWatchlistByUser(userId: string): Promise<Watchlist[]>;
  addToWatchlist(watchlistItem: InsertWatchlist): Promise<Watchlist>;
  removeFromWatchlist(userId: string, symbol: string): Promise<void>;

  // Trading Bot methods
  createTradingBot(bot: InsertTradingBot): Promise<TradingBot>;
  getTradingBotsByUser(userId: string): Promise<TradingBot[]>;
  updateTradingBot(botId: string, updates: Partial<TradingBot>): Promise<void>;
  deleteTradingBot(botId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private cryptocurrencies: Map<string, Cryptocurrency>;
  private orders: Map<string, Order>;
  private portfolios: Map<string, Portfolio>;
  private watchlists: Map<string, Watchlist>;
  private tradingBots: Map<string, TradingBot>;

  constructor() {
    this.users = new Map();
    this.cryptocurrencies = new Map();
    this.orders = new Map();
    this.portfolios = new Map();
    this.watchlists = new Map();
    this.tradingBots = new Map();

    // Initialize with some default cryptocurrencies
    this.initializeDefaultCryptos();
  }

  private initializeDefaultCryptos() {
    const defaultCryptos: InsertCryptocurrency[] = [
      {
        id: 'btc-usdt',
        symbol: 'BTC/USDT',
        name: 'Bitcoin',
        currentPrice: '43250.00',
        priceChange24h: '2.3',
        priceChange5m: '0.8',
        priceChange1h: '1.2',
        volume24h: '28456.78',
        high24h: '43890.50',
        low24h: '42156.20'
      },
      {
        id: 'eth-usdt',
        symbol: 'ETH/USDT',
        name: 'Ethereum',
        currentPrice: '2580.50',
        priceChange24h: '1.8',
        priceChange5m: '-0.3',
        priceChange1h: '0.6',
        volume24h: '15234.56',
        high24h: '2620.80',
        low24h: '2534.20'
      },
      {
        id: 'ada-usdt',
        symbol: 'ADA/USDT',
        name: 'Cardano',
        currentPrice: '0.485',
        priceChange24h: '-0.9',
        priceChange5m: '0.1',
        priceChange1h: '-0.4',
        volume24h: '8934.12',
        high24h: '0.495',
        low24h: '0.478'
      },
      {
        id: 'dot-usdt',
        symbol: 'DOT/USDT',
        name: 'Polkadot',
        currentPrice: '6.42',
        priceChange24h: '0.7',
        priceChange5m: '0.2',
        priceChange1h: '0.5',
        volume24h: '5678.90',
        high24h: '6.58',
        low24h: '6.35'
      },
      {
        id: 'sol-usdt',
        symbol: 'SOL/USDT',
        name: 'Solana',
        currentPrice: '98.75',
        priceChange24h: '5.2',
        priceChange5m: '1.8',
        priceChange1h: '3.1',
        volume24h: '12345.67',
        high24h: '102.30',
        low24h: '94.80'
      },
      {
        id: 'matic-usdt',
        symbol: 'MATIC/USDT',
        name: 'Polygon',
        currentPrice: '0.824',
        priceChange24h: '-2.1',
        priceChange5m: '-0.7',
        priceChange1h: '-1.2',
        volume24h: '6789.45',
        high24h: '0.851',
        low24h: '0.812'
      },
      {
        id: 'avax-usdt',
        symbol: 'AVAX/USDT',
        name: 'Avalanche',
        currentPrice: '36.45',
        priceChange24h: '3.7',
        priceChange5m: '0.9',
        priceChange1h: '2.1',
        volume24h: '4567.89',
        high24h: '37.20',
        low24h: '35.10'
      },
      {
        id: 'link-usdt',
        symbol: 'LINK/USDT',
        name: 'Chainlink',
        currentPrice: '14.89',
        priceChange24h: '-1.5',
        priceChange5m: '0.3',
        priceChange1h: '-0.8',
        volume24h: '3456.78',
        high24h: '15.25',
        low24h: '14.60'
      },
      {
        id: 'atom-usdt',
        symbol: 'ATOM/USDT',
        name: 'Cosmos',
        currentPrice: '9.67',
        priceChange24h: '2.9',
        priceChange5m: '0.4',
        priceChange1h: '1.1',
        volume24h: '2345.67',
        high24h: '9.95',
        low24h: '9.35'
      },
      {
        id: 'uni-usdt',
        symbol: 'UNI/USDT',
        name: 'Uniswap',
        currentPrice: '7.23',
        priceChange24h: '-3.2',
        priceChange5m: '-0.5',
        priceChange1h: '-1.8',
        volume24h: '1987.65',
        high24h: '7.56',
        low24h: '7.12'
      }
    ];

    defaultCryptos.forEach(crypto => {
      const technicalData = calculateTechnicalIndicators(parseFloat(crypto.currentPrice));
      this.cryptocurrencies.set(crypto.id, {
        ...crypto,
        rsi: technicalData.rsi.toString(),
        macd: technicalData.macd.toString(),
        macdSignal: technicalData.macdSignal.toString(),
        ma20: technicalData.ma20.toString(),
        ma50: technicalData.ma50.toString(),
        ma200: technicalData.ma200.toString(),
        bollingerUpper: technicalData.bollingerUpper.toString(),
        bollingerLower: technicalData.bollingerLower.toString(),
        volume24h: crypto.volume24h || '0',
        high24h: crypto.high24h || '0',
        low24h: crypto.low24h || '0',
        priceChange24h: crypto.priceChange24h || '0',
        priceChange5m: crypto.priceChange5m || '0',
        priceChange1h: crypto.priceChange1h || '0',
        updatedAt: new Date()
      });
    });

    // Add default watchlist items for demo user
    const defaultWatchlist = [
      { userId: 'demo-user-123', symbol: 'BTC/USDT' },
      { userId: 'demo-user-123', symbol: 'ETH/USDT' },
      { userId: 'demo-user-123', symbol: 'SOL/USDT' }
    ];

    defaultWatchlist.forEach(item => {
      const id = randomUUID();
      this.watchlists.set(id, {
        id,
        ...item,
        createdAt: new Date()
      });
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      balance: insertUser.balance || '10000.00', // Default balance
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserBalance(userId: string, balance: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      this.users.set(userId, { ...user, balance });
    }
  }

  // Cryptocurrency methods
  async getCryptocurrency(symbol: string): Promise<Cryptocurrency | undefined> {
    return Array.from(this.cryptocurrencies.values()).find(
      crypto => crypto.symbol === symbol
    );
  }

  async getAllCryptocurrencies(): Promise<Cryptocurrency[]> {
    return Array.from(this.cryptocurrencies.values());
  }

  async updateCryptocurrency(crypto: any): Promise<void> {
    const existing = this.cryptocurrencies.get(crypto.id);
    if (existing) {
      this.cryptocurrencies.set(crypto.id, {
        ...existing,
        ...crypto,
        updatedAt: new Date()
      });
    }
  }

  // Order methods
  async createOrder(order: InsertOrder & { botId?: string }): Promise<Order> {
    const id = randomUUID();
    const newOrder: Order = {
      ...order,
      id,
      botId: order.botId || null,
      status: order.type === 'bot' && order.botId ? 'active' : 'open',
      filledAmount: '0',
      price: order.price || null,
      total: order.total || null,
      takeProfit: order.takeProfit || null,
      stopLoss: order.stopLoss || null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.orders.set(id, newOrder);
    return newOrder;
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter(order => order.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getOpenOrders(): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter(order => order.status === 'open');
  }

  async updateOrderStatus(orderId: string, status: string, filledAmount?: string): Promise<void> {
    const order = this.orders.get(orderId);
    if (order) {
      this.orders.set(orderId, {
        ...order,
        status,
        filledAmount: filledAmount || order.filledAmount,
        updatedAt: new Date()
      });
    }
  }

  // Portfolio methods
  async getPortfolioByUser(userId: string): Promise<Portfolio[]> {
    return Array.from(this.portfolios.values())
      .filter(portfolio => portfolio.userId === userId);
  }

  async updatePortfolio(userId: string, symbol: string, amount: string, avgPrice: string): Promise<void> {
    const existingPortfolio = Array.from(this.portfolios.values())
      .find(p => p.userId === userId && p.symbol === symbol);

    if (existingPortfolio) {
      this.portfolios.set(existingPortfolio.id, {
        ...existingPortfolio,
        amount,
        avgPrice,
        updatedAt: new Date()
      });
    } else {
      const id = randomUUID();
      const newPortfolio: Portfolio = {
        id,
        userId,
        symbol,
        amount,
        avgPrice,
        updatedAt: new Date()
      };
      this.portfolios.set(id, newPortfolio);
    }
  }

  // Watchlist methods
  async getWatchlistByUser(userId: string): Promise<Watchlist[]> {
    return Array.from(this.watchlists.values())
      .filter(watchlist => watchlist.userId === userId);
  }

  async addToWatchlist(watchlistItem: InsertWatchlist): Promise<Watchlist> {
    const id = randomUUID();
    const newWatchlist: Watchlist = {
      ...watchlistItem,
      id,
      createdAt: new Date()
    };
    this.watchlists.set(id, newWatchlist);
    return newWatchlist;
  }

  async removeFromWatchlist(userId: string, symbol: string): Promise<void> {
    const watchlistItem = Array.from(this.watchlists.entries())
      .find(([_, item]) => item.userId === userId && item.symbol === symbol);
    
    if (watchlistItem) {
      this.watchlists.delete(watchlistItem[0]);
    }
  }

  // Trading Bot methods
  async createTradingBot(bot: InsertTradingBot): Promise<TradingBot> {
    const id = randomUUID();
    const newBot: TradingBot = {
      ...bot,
      id,
      isActive: bot.isActive || false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.tradingBots.set(id, newBot);
    return newBot;
  }

  async getTradingBotsByUser(userId: string): Promise<TradingBot[]> {
    return Array.from(this.tradingBots.values())
      .filter(bot => bot.userId === userId);
  }

  async updateTradingBot(botId: string, updates: Partial<TradingBot>): Promise<void> {
    const bot = this.tradingBots.get(botId);
    if (bot) {
      this.tradingBots.set(botId, {
        ...bot,
        ...updates,
        updatedAt: new Date()
      });
    }
  }

  async deleteTradingBot(botId: string): Promise<void> {
    this.tradingBots.delete(botId);
  }
}

export const storage = new MemStorage();
