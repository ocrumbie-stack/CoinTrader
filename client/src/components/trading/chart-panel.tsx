"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, BarChart3 } from "lucide-react";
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

  // --- Fetch candlesticks (adds explicit queryFn and better errors) ---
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

  // --- Transform data for lightweight-charts ---
  const lcCandles = candlestickData.map((c) => {
    const open = parseFloat(c.open);
    const high = parseFloat(c.high);
    const low = parseFloat(c.low);
    const close = parseFloat(c.close);
    const tsRaw = Number(c.timestamp);
    const time = String(tsRaw).length === 10 ? tsRaw : Math.floor(tsRaw / 1000); // seconds
    return { time, open, high, low, close };
  });

  const lcSma20 =
    showIndicators
      ? (candlestickData
          .map((_, i) => {
            if (i < 19) return null;
            const avg =
              candlestickData
                .slice(i - 19, i + 1)
                .reduce((s, k) => s + parseFloat(k.close), 0) / 20;
            const tsRaw = Number(candlestickData[i].timestamp);
            const time = String(tsRaw).length === 10 ? tsRaw : Math.floor(tsRaw / 1000);
            return { time, value: avg };
          })
          .filter(Boolean) as { time: number; value: number }[])
      : [];

  // --- Chart creation / updates ---
  const lcRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!lcRef.current || lcCandles.length === 0) return;

    let chart: any, candleSeries: any, smaSeries: any, ro: ResizeObserver | null = null;

    (async () => {
      const { createChart, CrosshairMode } = await import("lightweight-charts");

      chart = createChart(lcRef.current, {
        width: lcRef.current.clientWidth,
        height: lcRef.current.clientHeight,
        layout: { background: { type: "solid", color: "#0b0f14" }, textColor: "#9ca3af" },
        grid: {
          horzLines: { color: "#111827" },
          vertLines: { color: "#111827" },
        },
        rightPriceScale: { borderVisible: false },
        timeScale: {
          borderVisible: false,
          timeVisible: true,
          secondsVisible: timeframe === "1m",
        },
        crosshair: { mode: CrosshairMode.Normal },
      });

      candleSeries = chart.addCandlestickSeries({
        upColor: "#22c55e",
        downColor: "#ef4444",
        borderUpColor: "#22c55e",
        borderDownColor: "#ef4444",
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
      });
      candleSeries.setData(lcCandles);

      if (lcSma20.length) {
        smaSeries = chart.addLineSeries({ lineWidth: 2 });
        smaSeries.setData(lcSma20);
      }

      chart.timeScale().fitContent();

      // Resize observer
      ro = new ResizeObserver(() => {
        if (!lcRef.current) return;
        chart.applyOptions({
          width: lcRef.current.clientWidth,
          height: lcRef.current.clientHeight,
        });
      });
      ro.observe(lcRef.current);
    })();

    return () => {
      ro?.disconnect();
      if (chart) chart.remove();
    };
    // Rebuild when timeframe, indicator toggle, or data changes
  }, [timeframe, showIndicators, candlestickData]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Helpers for header ---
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

  // --- Render ---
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

      {/* Chart Area — explicit height so the canvas can render */}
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
            </div>
          </div>
        ) : lcCandles.length > 0 ? (
          <div ref={lcRef} className="absolute inset-0" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <p className="text-text-secondary">No chart data available</p>
            </div>
          </div>
        )}

        {/* Current price pill */}
        {priceUpdate && lcCandles.length > 0 && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-profit text-white text-xs px-2 py-1 rounded-l font-mono">
            ${formatPrice(priceUpdate.price)}
          </div>
        )}
      </div>
    </div>
  );
}
test
