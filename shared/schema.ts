import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  balance: decimal("balance", { precision: 20, scale: 8 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const cryptocurrencies = pgTable("cryptocurrencies", {
  id: varchar("id").primaryKey(),
  symbol: text("symbol").notNull(),
  name: text("name").notNull(),
  currentPrice: decimal("current_price", { precision: 20, scale: 8 }).notNull(),
  priceChange24h: decimal("price_change_24h", { precision: 10, scale: 4 }).default("0"),
  priceChange5m: decimal("price_change_5m", { precision: 10, scale: 4 }).default("0"),
  priceChange1h: decimal("price_change_1h", { precision: 10, scale: 4 }).default("0"),
  volume24h: decimal("volume_24h", { precision: 20, scale: 8 }).default("0"),
  high24h: decimal("high_24h", { precision: 20, scale: 8 }).default("0"),
  low24h: decimal("low_24h", { precision: 20, scale: 8 }).default("0"),
  rsi: decimal("rsi", { precision: 5, scale: 2 }),
  macd: decimal("macd", { precision: 10, scale: 6 }),
  macdSignal: decimal("macd_signal", { precision: 10, scale: 6 }),
  ma20: decimal("ma_20", { precision: 20, scale: 8 }),
  ma50: decimal("ma_50", { precision: 20, scale: 8 }),
  ma200: decimal("ma_200", { precision: 20, scale: 8 }),
  bollingerUpper: decimal("bollinger_upper", { precision: 20, scale: 8 }),
  bollingerLower: decimal("bollinger_lower", { precision: 20, scale: 8 }),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(), // 'buy' | 'sell'
  type: text("type").notNull(), // 'market' | 'limit' | 'bot'
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  price: decimal("price", { precision: 20, scale: 8 }),
  status: text("status").notNull().default("open"), // 'open' | 'filled' | 'cancelled' | 'partial' | 'active'
  filledAmount: decimal("filled_amount", { precision: 20, scale: 8 }).default("0"),
  total: decimal("total", { precision: 20, scale: 8 }),
  takeProfit: jsonb("take_profit"), // { price: string, type: 'price' | 'percentage' }
  stopLoss: jsonb("stop_loss"), // { price: string, type: 'price' | 'percentage', trailing?: { percentage: string } }
  botId: varchar("bot_id"), // Reference to trading bot if this is a bot order
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const portfolios = pgTable("portfolios", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  symbol: text("symbol").notNull(),
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  avgPrice: decimal("avg_price", { precision: 20, scale: 8 }).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const watchlists = pgTable("watchlists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  symbol: text("symbol").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tradingBots = pgTable("trading_bots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'grid' | 'dca' | 'momentum' | 'rsi' | 'macd'
  symbol: text("symbol").notNull(),
  isActive: boolean("is_active").default(false),
  config: jsonb("config").notNull(),
  stats: jsonb("stats").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertCryptocurrencySchema = createInsertSchema(cryptocurrencies);

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPortfolioSchema = createInsertSchema(portfolios).omit({
  id: true,
  updatedAt: true,
});

export const insertWatchlistSchema = createInsertSchema(watchlists).omit({
  id: true,
  createdAt: true,
});

export const insertTradingBotSchema = createInsertSchema(tradingBots).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type User = typeof users.$inferSelect;
export type Cryptocurrency = typeof cryptocurrencies.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Portfolio = typeof portfolios.$inferSelect;
export type Watchlist = typeof watchlists.$inferSelect;
export type TradingBot = typeof tradingBots.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertCryptocurrency = z.infer<typeof insertCryptocurrencySchema>;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type InsertPortfolio = z.infer<typeof insertPortfolioSchema>;
export type InsertWatchlist = z.infer<typeof insertWatchlistSchema>;
export type InsertTradingBot = z.infer<typeof insertTradingBotSchema>;



// WebSocket message types
export interface PriceUpdate {
  symbol: string;
  price: string;
  priceChange24h: string;
  volume24h: string;
  high24h: string;
  low24h: string;
  timestamp: number;
}

export interface OrderBookEntry {
  price: string;
  amount: string;
  total: string;
}

export interface OrderBookData {
  symbol: string;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface CandlestickData {
  timestamp: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
}
