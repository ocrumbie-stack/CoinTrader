"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, BarChart3 } from "lucide-react";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useTrading } from "@/contexts/trading-context";
import { useWebSocket } from "@/hooks/use-websocket";
import type { CandlestickData } from "@shared/schema";
import { cn } from "@/lib/utils";

interface ChartPanelProps {
  className?: string;
}

export function ChartPanel({ className }: ChartPanelProps) {
  const [timeframe, setTimeframe] = useState<"1m" | "5m" | "15m" | "1h" | "4h" | "1d">("1m");
  const [showIndicators, setShowIndicators] = useState(false);

  const { selectedSymbol, getCurrentCrypto } = useTrading();
  const { priceUpdates } = useWebSocket();

  const currentCrypto = getCurrentCrypto();
  const priceUpdate = priceUpdates.find((p) => p.symbol === selectedSymbol);

  // Encode symbol for API (e.g., BTC/USDT -> BTC%2FUSDT)
  const encodedSymbol = selectedSymbol.replace("/", "%2F");

  // --- Data fetch (adds explicit queryFn and better errors) ---
  const {
    data: candlestickData = [],
    isLoading,
    error,
  } = useQuery<CandlestickData[]>({
    queryKey: ["/api/candlestick", encodedSymbol, timeframe],
    enabled: !!selectedSymbol,
    refetchInterval: 30_000,
    queryFn: async ({ queryKey }) => {
      const [base, sym, tf] = queryKey as [string, string, string];
      const res = await fetch(`${base}/${sym}?tf=${tf}`, { cache: "no-store" });
      if (!res.ok) {
        const msg = await res.text().catch(() => "");
        throw new Error(`Candles request failed (${res.status}): ${msg || res.statusText}`);
      }
      return res.json();
    },
  });

  // --- Transform for Recharts ---
  const chartData = candlestickData.map((candle, index) => {
    const open = parseFloat(candle.open);
    const close = parseFloat(candle.close);
    const high = parseFloat(candle.high);
    const low = parseFloat(candle.low);

    const tsRaw = Number(candle.timestamp);
    const ts = String(tsRaw).length === 10 ? tsRaw * 1000 : tsRaw; // handle sec vs ms

    const isGreen = close >= open;

    // SMA20
    const sma20 =
      index >= 19
        ? candlestickData
            .slice(index - 19, index + 1)
            .reduce((sum, c) => sum + parseFloat(c.close), 0) / 20
        : null;

    const timeFormat =
      timeframe === "1m" || timeframe === "5m" || timeframe === "15m"
        ? { hour: "2-digit" as const, minute: "2-digit" as const }
        : timeframe === "1h" || timeframe === "4h"
        ? { month: "short" as const, day: "2-digit" as const, hour: "2-digit" as const }
        : { month: "short" as const, day: "2-digit" as const };

    return {
      time: new Date(ts).toLocaleString("en-US", timeFormat),
      timestamp: ts,
      open,
      high,
      low,
      close,
      volume: parseFloat(candle.volume),
      isGreen,
      sma20,
    };
  });

  // Debug
  useEffect(() => {
    if (error) {
      console.log("Chart error:", {
        selectedSymbol,
        encodedSymbol,
        url: `/api/candlestick/${encodedSymbol}?tf=${timeframe}`,
        error: (error as Error).message,
      });
    } else if (candlestickData.length) {
      console.log("Candlestick chart loaded:", {
        selectedSymbol,
        timeframe,
        points: candlestickData.length,
      });
    }
  }, [error, candlestickData, selectedSymbol, encodedSymbol, timeframe]);

  const getCryptoIcon = (symbol: string) => {
    const colors: Record<string, string> = {
      "BTC/USDT": "bg-orange-500",
      "ETH/USDT": "bg-blue-600",
      "ADA/USDT": "bg-blue-500",
      "DOT/USDT": "bg-pink-500",
    };
    const icons: Record<string, string> = {
      "BTC/USDT": "₿",
      "ETH/USDT": "Ξ",
      "ADA/USDT": "₳",
      "DOT/USDT": "•",
    };
    return {
      color: colors[symbol] || "bg-gray-500",
      icon: icons[symbol] || symbol.charAt(0),
    };
  };

  const formatPrice = (price?: string) => {
    if (!price) return "0.00";
    const num = parseFloat(price);
    return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatChange = (change?: string) => {
    if (!change) return "+0.0%";
    const n = parseFloat(change);
    const sign = n >= 0 ? "+" : "";
    return `${sign}${n.toFixed(1)}%`;
  };

  const { color, icon } = getCryptoIcon(selectedSymbol);
  const changeNum = parseFloat(priceUpdate?.priceChange24h || currentCrypto?.priceChange24h || "0");

  return (
    <div className={cn("flex-1 bg-trading-bg flex flex-col", className)}>
      {/* Header */}
      <div className="h-12 bg-trading-panel border-b border-trading-border flex items-center justify-between px-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={cn("w-6 h-6 rounded-full flex items-center justify-center", color)}>
              <span className="text-xs font-bold text-white">{icon}</span>
            </div>
            <h2 className="text-lg font-semibold">{selectedSymbol}</h2>
            <div className={cn("text-sm", changeNum >= 0 ? "text-profit" : "text-loss")}>
              {formatChange(priceUpdate?.priceChange24h || currentCrypto?.priceChange24h || undefined)}
            </div>
          </div>

          <div className="flex items-center space-x-4 text-sm">
            <div>
              <span className="text-text-secondary">24h High:</span>
              <span className="font-mono ml-1">
                {formatPrice(priceUpdate?.high24h || currentCrypto?.high24h || undefined)}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">24h Low:</span>
              <span className="font-mono ml-1">
                {formatPrice(priceUpdate?.low24h || currentCrypto?.low24h || undefined)}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">Volume:</span>
              <span className="font-mono ml-1">
                {formatPrice(priceUpdate?.volume24h || currentCrypto?.volume24h || undefined)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex bg-trading-border rounded-lg p-1">
            {(["1m", "5m", "15m", "1h", "4h", "1d"] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={cn(
                  "px-3 py-1 text-xs rounded",
                  timeframe === tf ? "bg-trading-buy text-white" : "text-text-secondary hover:text-text-primary"
                )}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowIndicators((v) => !v)}
            className={cn(
              "px-3 py-1 text-xs rounded flex items-center space-x-1",
              showIndicators ? "bg-trading-buy text-white" : "bg-trading-border hover:bg-trading-border/80"
            )}
          >
            <BarChart3 className="w-3 h-3" />
            <span>Indicators</span>
          </button>
        </div>
      </div>

      {/* Chart Area — explicit height so ResponsiveContainer can render */}
      <div className="relative bg-trading-bg h-[460px] md:h-[520px] lg:h-[600px]">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-text-muted mx-auto mb-4 animate-pulse" />
              <p className="text-text-secondary">Loading chart data...</p>
            </div>
          </div>
        ) : error ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-400">Chart data temporarily unavailable</p>
              <p className="text-text-muted text-sm mt-2">Other features are working normally</p>
            </div>
          </div>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "#9ca3af" }}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                domain={["dataMin - 10", "dataMax + 10"]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "#9ca3af" }}
                tickFormatter={(value: number) => `$${value.toLocaleString()}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#2d2d2d",
                  border: "1px solid #374151",
                  borderRadius: "8px",
                  color: "#ffffff",
                }}
                labelFormatter={(label) => `Time: ${label}`}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length > 0) {
                    const data = payload[0].payload as any;
                    return (
                      <div className="bg-gray-800 border border-gray-600 rounded p-3 text-white text-sm">
                        <p className="font-medium mb-2">{`Time: ${label}`}</p>
                        <div className="space-y-1">
                          <p>
                            <span className="text-gray-400">Open:</span> ${data.open.toFixed(2)}
                          </p>
                          <p>
                            <span className="text-gray-400">High:</span> ${data.high.toFixed(2)}
                          </p>
                          <p>
                            <span className="text-gray-400">Low:</span> ${data.low.toFixed(2)}
                          </p>
                          <p>
                            <span className="text-gray-400">Close:</span> ${data.close.toFixed(2)}
                          </p>
                          <p className={data.isGreen ? "text-green-400" : "text-red-400"}>
                            <span className="text-gray-400">Change:</span>{" "}
                            {data.isGreen ? "+" : ""}${(data.close - data.open).toFixed(2)}
                          </p>
                          {showIndicators && data.sma20 && (
                            <p>
                              <span className="text-gray-400">SMA20:</span> ${data.sma20.toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              {/* High / Low / Close / Open */}
              <Line type="linear" dataKey="high" stroke="#10b981" strokeWidth={1} strokeOpacity={0.7} dot={false} isAnimationActive={false} name="High" />
              <Line type="linear" dataKey="low" stroke="#ef4444" strokeWidth={1} strokeOpacity={0.7} dot={false} isAnimationActive={false} name="Low" />
              <Line type="linear" dataKey="close" stroke="#22c55e" strokeWidth={2} dot={false} isAnimationActive={false} name="Close" />
              <Line type="linear" dataKey="open" stroke="#64748b" strokeWidth={1} strokeOpacity={0.8} strokeDasharray="3 3" dot={false} isAnimationActive={false} name="Open" />

              {/* Optional SMA20 */}
              {showIndicators && (
                <Line type="linear" dataKey="sma20" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} name="SMA20" />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <p className="text-text-secondary">No chart data available</p>
            </div>
          </div>
        )}

        {/* Current Price Badge */}
        {priceUpdate && chartData.length > 0 && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-profit text-white text-xs px-2 py-1 rounded-l font-mono">
            ${formatPrice(priceUpdate.price)}
          </div>
        )}
      </div>
    </div>
  );
}
