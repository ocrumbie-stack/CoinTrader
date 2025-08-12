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
  type PriceUpdate,
  type OrderBookData,
  type CandlestickData
} from "@shared/schema";
import { randomUUID } from "crypto";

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
  createOrder(order: InsertOrder): Promise<Order>;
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
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private cryptocurrencies: Map<string, Cryptocurrency>;
  private orders: Map<string, Order>;
  private portfolios: Map<string, Portfolio>;
  private watchlists: Map<string, Watchlist>;

  constructor() {
    this.users = new Map();
    this.cryptocurrencies = new Map();
    this.orders = new Map();
    this.portfolios = new Map();
    this.watchlists = new Map();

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
        volume24h: '5678.90',
        high24h: '6.58',
        low24h: '6.35'
      }
    ];

    defaultCryptos.forEach(crypto => {
      this.cryptocurrencies.set(crypto.id, {
        ...crypto,
        updatedAt: new Date()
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

  async updateCryptocurrency(crypto: InsertCryptocurrency): Promise<void> {
    this.cryptocurrencies.set(crypto.id, {
      ...crypto,
      updatedAt: new Date()
    });
  }

  // Order methods
  async createOrder(order: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const newOrder: Order = {
      ...order,
      id,
      status: 'open',
      filledAmount: '0',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.orders.set(id, newOrder);
    return newOrder;
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter(order => order.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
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
}

export const storage = new MemStorage();
