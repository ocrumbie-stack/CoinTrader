import { IStorage } from './storage';
import { randomUUID } from 'crypto';

export interface TradingBot {
  id: string;
  userId: string;
  name: string;
  type: 'grid' | 'dca' | 'momentum' | 'rsi' | 'macd' | 'ema';
  symbol: string;
  isActive: boolean;
  config: BotConfig;
  stats: BotStats;
  createdAt: Date;
  updatedAt: Date;
}

export interface BotConfig {
  // Grid Bot
  gridLevels?: number;
  gridSpacing?: number;
  baseAmount?: string;
  
  // DCA Bot
  dcaAmount?: string;
  dcaInterval?: number; // minutes
  
  // Technical indicators
  rsiLower?: number;
  rsiUpper?: number;
  
  // Moving Average Bot
  fastEma?: number; // Fast EMA period (e.g., 12)
  slowEma?: number; // Slow EMA period (e.g., 26)
  longEma?: number; // Long-term EMA period (e.g., 50)
  
  // Common
  maxAmount?: string;
  stopLoss?: string;
  takeProfit?: string;
}

export interface BotStats {
  ordersExecuted: number;
  totalProfit: string;
  totalVolume: string;
  winRate: number;
  lastExecuted?: Date;
  // EMA tracking for crossover detection
  lastFastEma?: number;
  lastSlowEma?: number;
  lastLongEma?: number;
}

export class TradingBotEngine {
  private bots: Map<string, TradingBot> = new Map();
  private storage: IStorage;
  private intervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(storage: IStorage) {
    this.storage = storage;
  }

  async createBot(userId: string, config: {
    name: string;
    type: TradingBot['type'];
    symbol: string;
    config: BotConfig;
  }): Promise<TradingBot> {
    const id = randomUUID();
    const bot: TradingBot = {
      id,
      userId,
      name: config.name,
      type: config.type,
      symbol: config.symbol,
      isActive: false,
      config: config.config,
      stats: {
        ordersExecuted: 0,
        totalProfit: '0',
        totalVolume: '0',
        winRate: 0
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.bots.set(id, bot);
    
    // Also save to storage
    await this.storage.createTradingBot({
      userId: bot.userId,
      name: bot.name,
      type: bot.type,
      symbol: bot.symbol,
      isActive: bot.isActive,
      config: bot.config,
      stats: bot.stats
    });
    
    return bot;
  }

  async startBot(botId: string): Promise<void> {
    const bot = this.bots.get(botId);
    if (!bot) throw new Error('Bot not found');

    bot.isActive = true;
    bot.updatedAt = new Date();

    // Update in storage
    await this.storage.updateTradingBot(botId, { isActive: true });

    // Set up bot execution interval based on type
    const interval = this.getExecutionInterval(bot.type);
    const timer = setInterval(() => {
      this.executeBot(botId).catch(console.error);
    }, interval);

    this.intervals.set(botId, timer);
  }

  async stopBot(botId: string): Promise<void> {
    const bot = this.bots.get(botId);
    if (!bot) throw new Error('Bot not found');

    bot.isActive = false;
    bot.updatedAt = new Date();

    // Update in storage
    await this.storage.updateTradingBot(botId, { isActive: false });

    const timer = this.intervals.get(botId);
    if (timer) {
      clearInterval(timer);
      this.intervals.delete(botId);
    }
  }

  async getUserBots(userId: string): Promise<TradingBot[]> {
    const storageBots = await this.storage.getTradingBotsByUser(userId);
    
    // Sync with memory storage
    storageBots.forEach(bot => {
      this.bots.set(bot.id, {
        ...bot,
        type: bot.type as TradingBot['type'],
        isActive: bot.isActive || false,
        config: bot.config as BotConfig,
        stats: bot.stats as BotStats
      });
    });
    
    return Array.from(this.bots.values()).filter(bot => bot.userId === userId);
  }

  async deleteBot(botId: string): Promise<void> {
    await this.stopBot(botId);
    await this.storage.deleteTradingBot(botId);
    this.bots.delete(botId);
  }

  private async executeBot(botId: string): Promise<void> {
    const bot = this.bots.get(botId);
    if (!bot || !bot.isActive) return;

    try {
      const crypto = await this.storage.getCryptocurrency(bot.symbol);
      if (!crypto) return;

      const currentPrice = parseFloat(crypto.currentPrice);
      const rsi = parseFloat(crypto.rsi || '50');
      const macd = parseFloat(crypto.macd || '0');
      const macdSignal = parseFloat(crypto.macdSignal || '0');

      let shouldBuy = false;
      let shouldSell = false;
      let amount = '0';

      switch (bot.type) {
        case 'grid':
          ({ shouldBuy, shouldSell, amount } = this.executeGridStrategy(bot, currentPrice));
          break;
        case 'dca':
          ({ shouldBuy, amount } = this.executeDCAStrategy(bot, currentPrice));
          break;
        case 'momentum':
          ({ shouldBuy, shouldSell, amount } = this.executeMomentumStrategy(bot, currentPrice, macd, macdSignal));
          break;
        case 'rsi':
          ({ shouldBuy, shouldSell, amount } = this.executeRSIStrategy(bot, currentPrice, rsi));
          break;
        case 'macd':
          ({ shouldBuy, shouldSell, amount } = this.executeMACDStrategy(bot, currentPrice, macd, macdSignal));
          break;
        case 'ema':
          ({ shouldBuy, shouldSell, amount } = this.executeEMAStrategy(bot, currentPrice));
          break;
      }

      if (shouldBuy && parseFloat(amount) > 0) {
        await this.placeBuyOrder(bot, amount, currentPrice);
      } else if (shouldSell && parseFloat(amount) > 0) {
        await this.placeSellOrder(bot, amount, currentPrice);
      }

    } catch (error) {
      console.error(`Error executing bot ${botId}:`, error);
    }
  }

  private executeGridStrategy(bot: TradingBot, currentPrice: number): {
    shouldBuy: boolean;
    shouldSell: boolean;
    amount: string;
  } {
    const { gridLevels = 10, gridSpacing = 0.5, baseAmount = '10' } = bot.config;
    
    // Simplified grid logic - buy low, sell high
    const priceChange = Math.random() - 0.5; // Simulate price movement
    const shouldBuy = priceChange < -0.2;
    const shouldSell = priceChange > 0.2;
    
    return {
      shouldBuy,
      shouldSell,
      amount: baseAmount
    };
  }

  private executeDCAStrategy(bot: TradingBot, currentPrice: number): {
    shouldBuy: boolean;
    amount: string;
  } {
    const { dcaAmount = '10', dcaInterval = 60 } = bot.config;
    
    // DCA always buys at intervals
    const timeSinceLastExecution = bot.stats.lastExecuted 
      ? Date.now() - bot.stats.lastExecuted.getTime()
      : dcaInterval * 60 * 1000;
    
    const shouldBuy = timeSinceLastExecution >= dcaInterval * 60 * 1000;
    
    return {
      shouldBuy,
      amount: dcaAmount
    };
  }

  private executeMomentumStrategy(bot: TradingBot, currentPrice: number, macd: number, macdSignal: number): {
    shouldBuy: boolean;
    shouldSell: boolean;
    amount: string;
  } {
    const { baseAmount = '10' } = bot.config;
    
    // Momentum based on MACD crossover
    const shouldBuy = macd > macdSignal && macd > 0;
    const shouldSell = macd < macdSignal && macd < 0;
    
    return {
      shouldBuy,
      shouldSell,
      amount: baseAmount
    };
  }

  private executeRSIStrategy(bot: TradingBot, currentPrice: number, rsi: number): {
    shouldBuy: boolean;
    shouldSell: boolean;
    amount: string;
  } {
    const { rsiLower = 30, rsiUpper = 70, baseAmount = '10' } = bot.config;
    
    const shouldBuy = rsi < rsiLower; // Oversold
    const shouldSell = rsi > rsiUpper; // Overbought
    
    return {
      shouldBuy,
      shouldSell,
      amount: baseAmount
    };
  }

  private executeMACDStrategy(bot: TradingBot, currentPrice: number, macd: number, macdSignal: number): {
    shouldBuy: boolean;
    shouldSell: boolean;
    amount: string;
  } {
    const { baseAmount = '10' } = bot.config;
    
    // MACD crossover strategy
    const shouldBuy = macd > macdSignal;
    const shouldSell = macd < macdSignal;
    
    return {
      shouldBuy,
      shouldSell,
      amount: baseAmount
    };
  }

  private async placeBuyOrder(bot: TradingBot, amount: string, price: number): Promise<void> {
    try {
      const order = await this.storage.createOrder({
        userId: bot.userId,
        symbol: bot.symbol,
        side: 'buy',
        type: 'market',
        amount,
        price: price.toString(),
        total: (parseFloat(amount) * price).toString(),
        botId: bot.id
      });
      
      // Immediately fill bot orders
      await this.storage.updateOrderStatus(order.id, 'filled', amount);

      // Update bot stats
      bot.stats.ordersExecuted++;
      bot.stats.totalVolume = (parseFloat(bot.stats.totalVolume) + parseFloat(amount) * price).toString();
      bot.stats.lastExecuted = new Date();
      bot.updatedAt = new Date();

      // Update in storage
      await this.storage.updateTradingBot(bot.id, { stats: bot.stats });

      console.log(`Bot ${bot.name} placed buy order: ${amount} ${bot.symbol} at $${price}`);
    } catch (error) {
      console.error(`Failed to place buy order for bot ${bot.name}:`, error);
    }
  }

  private async placeSellOrder(bot: TradingBot, amount: string, price: number): Promise<void> {
    try {
      const order = await this.storage.createOrder({
        userId: bot.userId,
        symbol: bot.symbol,
        side: 'sell',
        type: 'market',
        amount,
        price: price.toString(),
        total: (parseFloat(amount) * price).toString(),
        botId: bot.id
      });
      
      // Immediately fill bot orders
      await this.storage.updateOrderStatus(order.id, 'filled', amount);

      // Update bot stats
      bot.stats.ordersExecuted++;
      bot.stats.totalVolume = (parseFloat(bot.stats.totalVolume) + parseFloat(amount) * price).toString();
      bot.stats.lastExecuted = new Date();
      bot.updatedAt = new Date();

      // Update in storage
      await this.storage.updateTradingBot(bot.id, { stats: bot.stats });

      console.log(`Bot ${bot.name} placed sell order: ${amount} ${bot.symbol} at $${price}`);
    } catch (error) {
      console.error(`Failed to place sell order for bot ${bot.name}:`, error);
    }
  }

  private executeEMAStrategy(bot: TradingBot, currentPrice: number): {
    shouldBuy: boolean;
    shouldSell: boolean;
    amount: string;
  } {
    const { fastEma = 12, slowEma = 26, longEma = 50, baseAmount = '10' } = bot.config;
    
    // Calculate current EMAs (simplified calculation for demo)
    const fastEmaValue = this.calculateSimpleEMA(currentPrice, fastEma);
    const slowEmaValue = this.calculateSimpleEMA(currentPrice, slowEma);
    const longEmaValue = this.calculateSimpleEMA(currentPrice, longEma);
    
    // Get previous EMA values for crossover detection
    const prevFastEma = bot.stats.lastFastEma || fastEmaValue;
    const prevSlowEma = bot.stats.lastSlowEma || slowEmaValue;
    const prevLongEma = bot.stats.lastLongEma || longEmaValue;
    
    // EMA Crossover strategy:
    // Buy: Fast crosses above Slow AND both Fast and Slow are above Long (uptrend confirmation)
    const fastCrossedAboveSlow = prevFastEma <= prevSlowEma && fastEmaValue > slowEmaValue;
    const bothAboveLong = fastEmaValue > longEmaValue && slowEmaValue > longEmaValue;
    const shouldBuy = fastCrossedAboveSlow && bothAboveLong;
    
    // Sell: Fast crosses below Slow OR either Fast or Slow drops below Long
    const fastCrossedBelowSlow = prevFastEma >= prevSlowEma && fastEmaValue < slowEmaValue;
    const eitherBelowLong = fastEmaValue < longEmaValue || slowEmaValue < longEmaValue;
    const shouldSell = fastCrossedBelowSlow || eitherBelowLong;
    
    // Update bot stats with current EMA values for next iteration
    bot.stats.lastFastEma = fastEmaValue;
    bot.stats.lastSlowEma = slowEmaValue;
    bot.stats.lastLongEma = longEmaValue;
    
    return {
      shouldBuy,
      shouldSell,
      amount: baseAmount
    };
  }

  // Simplified EMA calculation for demo purposes
  private calculateSimpleEMA(currentPrice: number, period: number): number {
    // In a real implementation, this would use historical price data
    // For demo, we simulate EMA values based on current price with some variance
    const variance = (Math.random() - 0.5) * 0.02; // ±1% variance
    const smoothingFactor = 2 / (period + 1);
    return currentPrice * (1 + variance * smoothingFactor);
  }

  private getExecutionInterval(type: TradingBot['type']): number {
    switch (type) {
      case 'grid': return 30000; // 30 seconds
      case 'dca': return 60000; // 1 minute
      case 'momentum': return 15000; // 15 seconds
      case 'rsi': return 20000; // 20 seconds
      case 'macd': return 25000; // 25 seconds
      case 'ema': return 18000; // 18 seconds
      default: return 30000;
    }
  }
}