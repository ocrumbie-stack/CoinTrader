import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { calculateTechnicalIndicators } from "./technical-indicators";
import { insertOrderSchema, insertWatchlistSchema, insertTradingBotSchema } from "@shared/schema";
import type { PriceUpdate, OrderBookData, CandlestickData } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Initialize trading bot engine
  const { TradingBotEngine } = await import('./trading-bots');
  const botEngine = new TradingBotEngine(storage);

  // WebSocket server for real-time data
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store connected clients
  const clients = new Set<WebSocket>();

  wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('Client connected. Total clients:', clients.size);

    ws.on('close', () => {
      clients.delete(ws);
      console.log('Client disconnected. Total clients:', clients.size);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });

    // Send initial data
    sendPriceUpdates(ws);
    sendOrderBookData(ws);
  });

  // Broadcast to all connected clients
  function broadcast(data: any) {
    const message = JSON.stringify(data);
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  function sendPriceUpdates(ws?: WebSocket) {
    storage.getAllCryptocurrencies().then(cryptos => {
      const updates: PriceUpdate[] = cryptos.map(crypto => ({
        symbol: crypto.symbol,
        price: crypto.currentPrice,
        priceChange24h: crypto.priceChange24h || '0',
        volume24h: crypto.volume24h || '0',
        high24h: crypto.high24h || '0',
        low24h: crypto.low24h || '0',
        timestamp: Date.now()
      }));

      const message = { type: 'priceUpdates', data: updates };
      
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      } else {
        broadcast(message);
      }
    });
  }

  function sendOrderBookData(ws?: WebSocket) {
    // Generate dynamic order book data based on current crypto prices
    storage.getAllCryptocurrencies().then(cryptos => {
      const btc = cryptos.find(c => c.symbol === 'BTC/USDT');
      if (!btc) return;

      const currentPrice = parseFloat(btc.currentPrice);
      const spread = currentPrice * 0.0001; // 0.01% spread
      
      // Generate dynamic bids (buy orders) below current price
      const bids = [];
      for (let i = 0; i < 10; i++) {
        const price = currentPrice - spread * (i + 1) - (Math.random() * 0.5);
        const amount = 0.01 + Math.random() * 0.5;
        const total = price * amount;
        bids.push({
          price: price.toFixed(2),
          amount: amount.toFixed(4),
          total: total.toFixed(2)
        });
      }

      // Generate dynamic asks (sell orders) above current price
      const asks = [];
      for (let i = 0; i < 10; i++) {
        const price = currentPrice + spread * (i + 1) + (Math.random() * 0.5);
        const amount = 0.01 + Math.random() * 0.5;
        const total = price * amount;
        asks.push({
          price: price.toFixed(2),
          amount: amount.toFixed(4),
          total: total.toFixed(2)
        });
      }

      const orderBook: OrderBookData = {
        symbol: 'BTC/USDT',
        bids,
        asks,
        timestamp: Date.now()
      };

      const message = { type: 'orderBook', data: orderBook };
      
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      } else {
        broadcast(message);
      }
    });
  }

  // Simulate real-time price updates with small volatility
  setInterval(() => {
    // Update cryptocurrency prices with small random changes
    storage.getAllCryptocurrencies().then(cryptos => {
      cryptos.forEach(crypto => {
        const currentPrice = parseFloat(crypto.currentPrice);
        const volatility = 0.002; // 0.2% max change per update
        const change = (Math.random() - 0.5) * volatility;
        const newPrice = currentPrice * (1 + change);
        
        // Update 24h change based on price movement
        const currentChange = parseFloat(crypto.priceChange24h || '0');
        const newChange = currentChange + (change * 100);
        
        // Update volume slightly
        const currentVolume = parseFloat(crypto.volume24h || '0');
        const volumeChange = (Math.random() - 0.5) * 0.01;
        const newVolume = currentVolume * (1 + volumeChange);
        
        const technicalData = calculateTechnicalIndicators(newPrice);
        storage.updateCryptocurrency({
          id: crypto.id,
          symbol: crypto.symbol,
          name: crypto.name,
          currentPrice: newPrice.toFixed(crypto.symbol.includes('USDT') && newPrice < 1 ? 6 : 2),
          priceChange24h: Math.max(-10, Math.min(10, newChange)).toFixed(2),
          volume24h: newVolume.toFixed(2),
          high24h: Math.max(parseFloat(crypto.high24h || '0'), newPrice).toFixed(2),
          low24h: Math.min(parseFloat(crypto.low24h || '0'), newPrice).toFixed(2),
          rsi: technicalData.rsi.toString(),
          macd: technicalData.macd.toString(),
          macdSignal: technicalData.macdSignal.toString(),
          ma20: technicalData.ma20.toString(),
          ma50: technicalData.ma50.toString(),
          bollingerUpper: technicalData.bollingerUpper.toString(),
          bollingerLower: technicalData.bollingerLower.toString(),
        });
      });
    });
    
    sendPriceUpdates();
    sendOrderBookData();
  }, 1000);

  // REST API Routes

  // Get all cryptocurrencies
  app.get("/api/cryptocurrencies", async (req, res) => {
    try {
      const cryptos = await storage.getAllCryptocurrencies();
      res.json(cryptos);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cryptocurrencies" });
    }
  });

  // Get cryptocurrency by symbol
  app.get("/api/cryptocurrencies/:symbol", async (req, res) => {
    try {
      const crypto = await storage.getCryptocurrency(req.params.symbol);
      if (!crypto) {
        return res.status(404).json({ message: "Cryptocurrency not found" });
      }
      res.json(crypto);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cryptocurrency" });
    }
  });

  // Create order (simulated)
  app.post("/api/orders", async (req, res) => {
    try {
      const orderData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder({
        ...orderData,
        botId: req.body.botId || undefined
      });
      
      // Simulate order execution for market orders (but not for active bot orders)
      if (order.type === 'market' && order.status !== 'active') {
        await storage.updateOrderStatus(order.id, 'filled', order.amount);
        
        // Update portfolio
        const crypto = await storage.getCryptocurrency(order.symbol);
        if (crypto) {
          await storage.updatePortfolio(
            order.userId, 
            order.symbol, 
            order.amount, 
            crypto.currentPrice
          );
        }
      }

      res.json(order);
    } catch (error) {
      res.status(400).json({ message: "Failed to create order" });
    }
  });

  // Get user orders
  app.get("/api/orders/:userId", async (req, res) => {
    try {
      const orders = await storage.getOrdersByUser(req.params.userId);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  // Get user portfolio
  app.get("/api/portfolio/:userId", async (req, res) => {
    try {
      const portfolio = await storage.getPortfolioByUser(req.params.userId);
      res.json(portfolio);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch portfolio" });
    }
  });

  // Get user watchlist
  app.get("/api/watchlist/:userId", async (req, res) => {
    try {
      const watchlist = await storage.getWatchlistByUser(req.params.userId);
      res.json(watchlist);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch watchlist" });
    }
  });

  // Add to watchlist
  app.post("/api/watchlist", async (req, res) => {
    try {
      const watchlistData = insertWatchlistSchema.parse(req.body);
      const watchlistItem = await storage.addToWatchlist(watchlistData);
      res.json(watchlistItem);
    } catch (error) {
      res.status(400).json({ message: "Failed to add to watchlist" });
    }
  });

  // Remove from watchlist
  app.delete("/api/watchlist/:userId/:symbol", async (req, res) => {
    try {
      await storage.removeFromWatchlist(req.params.userId, req.params.symbol);
      res.json({ message: "Removed from watchlist" });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove from watchlist" });
    }
  });

  // Get candlestick data with optional timeframe support
  app.get("/api/candlestick/:symbol/:timeframe?", async (req, res) => {
    try {
      const { symbol, timeframe = '1m' } = req.params;
      const crypto = await storage.getCryptocurrency(symbol);
      
      if (!crypto) {
        return res.status(404).json({ message: "Cryptocurrency not found" });
      }

      // Generate realistic candlestick data based on timeframe
      const now = Date.now();
      const candlesticks: CandlestickData[] = [];
      const basePrice = parseFloat(crypto.currentPrice);
      
      // Timeframe configurations
      const timeframeConfig: Record<string, { interval: number, count: number, volatility: number }> = {
        '1m': { interval: 60000, count: 101, volatility: 0.001 },
        '5m': { interval: 300000, count: 101, volatility: 0.002 },
        '15m': { interval: 900000, count: 101, volatility: 0.003 },
        '1h': { interval: 3600000, count: 101, volatility: 0.005 },
        '4h': { interval: 14400000, count: 101, volatility: 0.008 },
        '1d': { interval: 86400000, count: 101, volatility: 0.015 }
      };
      
      const config = timeframeConfig[timeframe] || timeframeConfig['1m'];
      
      for (let i = config.count - 1; i >= 0; i--) {
        const timestamp = now - (i * config.interval);
        const volatility = config.volatility;
        
        // Create more realistic price movement with trends
        const trendFactor = Math.sin(i / 20) * 0.002; // Add subtle trend
        const open = basePrice * (1 + (Math.random() - 0.5) * volatility + trendFactor);
        const high = open * (1 + Math.random() * volatility * 2);
        const low = open * (1 - Math.random() * volatility * 2);
        const close = open * (1 + (Math.random() - 0.5) * volatility + trendFactor * 0.5);
        const volume = Math.random() * 100 * (1 + volatility * 100);

        candlesticks.push({
          timestamp,
          open: Math.max(open, 0).toFixed(2),
          high: Math.max(high, open, close).toFixed(2),
          low: Math.max(Math.min(low, open, close), 0.01).toFixed(2),
          close: Math.max(close, 0).toFixed(2),
          volume: volume.toFixed(2)
        });
      }

      res.json(candlesticks);
    } catch (error) {
      console.error('Candlestick API error:', error);
      res.status(500).json({ message: "Failed to fetch candlestick data" });
    }
  });

  // Trading Bot routes
  app.get("/api/bots/:userId", async (req, res) => {
    try {
      const bots = await botEngine.getUserBots(req.params.userId);
      res.json(bots);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trading bots" });
    }
  });

  app.post("/api/bots", async (req, res) => {
    try {
      const botData = insertTradingBotSchema.parse(req.body);
      const bot = await botEngine.createBot(botData.userId, {
        name: botData.name,
        type: botData.type as any,
        symbol: botData.symbol,
        config: botData.config as any
      });
      res.json(bot);
    } catch (error) {
      res.status(400).json({ message: "Failed to create trading bot" });
    }
  });

  // Execute bot - creates continuous order
  app.post("/api/bots/:botId/execute", async (req, res) => {
    try {
      const botId = req.params.botId;
      const { userId, symbol, takeProfit, stopLoss } = req.body;
      
      // Create an active bot order that represents the running bot
      const botOrder = await storage.createOrder({
        userId,
        symbol,
        side: 'buy', // Default side for display
        type: 'bot',
        amount: '0', // Amount will be dynamic
        takeProfit,
        stopLoss,
        botId
      });
      
      // Ensure the bot order shows as active
      await storage.updateOrderStatus(botOrder.id, 'active');
      
      // Start the bot execution
      await botEngine.startBot(botId);
      
      res.json({ 
        message: "Bot execution started",
        order: botOrder 
      });
    } catch (error) {
      res.status(400).json({ message: "Failed to start bot execution" });
    }
  });

  // Stop bot execution
  app.post("/api/orders/:orderId/cancel", async (req, res) => {
    try {
      const orderId = req.params.orderId;
      const { userId } = req.body;
      
      // Get the order to find the associated bot
      const orders = await storage.getOrdersByUser(userId);
      const order = orders.find(o => o.id === orderId);
      
      if (order && order.botId && order.status === 'active') {
        // Stop the bot
        await botEngine.stopBot(order.botId);
        
        // Update order status to cancelled
        await storage.updateOrderStatus(orderId, 'cancelled');
        
        res.json({ message: "Bot execution stopped" });
      } else {
        // Regular order cancellation
        await storage.updateOrderStatus(orderId, 'cancelled');
        res.json({ message: "Order cancelled" });
      }
    } catch (error) {
      res.status(400).json({ message: "Failed to cancel order" });
    }
  });

  app.delete("/api/bots/:botId", async (req, res) => {
    try {
      await botEngine.deleteBot(req.params.botId);
      res.json({ message: "Bot deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete bot" });
    }
  });

  return httpServer;
}
