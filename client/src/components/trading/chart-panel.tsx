"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, BarChart3 } from "lucide-react";
import { useTrading } from "@/contexts/trading-context";
import { useWebSocket } from "@/hooks/use-websocket";
import type { CandlestickData } from "@shared/schema";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    LightweightCharts?: any;
  }
}

const LW_URL =
  "https://unpkg.com/lightweight-charts@4.2.0/dist/lightweight-charts.standalone.production.js";

type TF = "1m" | "5m" | "15m" | "1h" | "4h" | "1d";

interface ChartPanelProps {
  className?: string;
}

/* ---------- helpers ---------- */

const tfToSec = (tf: TF) =>
  tf === "1m" ? 60 :
  tf === "5m" ? 300 :
  tf === "15m" ? 900 :
  tf === "1h" ? 3600 :
  tf === "4h" ? 14400 :        // 4h
  86400;                       // 1d

const floorToBucket = (unixSec: number, tf: TF) => {
  const step = tfToSec(tf);
  return Math.floor(unixSec / step) * step;
};

const ensureSeconds = (ts: number) => (String(ts).length === 10 ? ts : Math.floor(ts / 1000));

/* Sort ascending, drop NaN, and de-duplicate by time (last wins) */
function normalizeCandles(raw: CandlestickData[]) {
  const map = new Map<number, { time: number; open: number; high: number; low: number; close: number }>();
  for (const c of raw) {
    const time = ensureSeconds(Number(c.timestamp));
    const open = parseFloat(c.open);
    const high = parseFloat(c.high);
    const low = parseFloat(c.low);
    const close = parseFloat(c.close);
    if ([time, open, high, low, close].some((v) => Number.isNaN(v))) continue;
    map.set(time, { time, open, high, low, close }); // last one wins
  }
  return Array.from(map.values()).sort((a, b) => a.time - b.time);
}

/* ---------- component ---------- */

export function ChartPanel({ className }: ChartPanelProps) {
  const [timeframe, setTimeframe] = useState<TF>("1m");
  const [showIndicators, setShowIndicators] = useState(false);

  const { selectedSymbol, getCurrentCrypto } = useTrading();
  const { priceUpdates } = useWebSocket();

  const currentCrypto = getCurrentCrypto();
  const priceUpdate = priceUpdates.find((p) => p.symbol === selectedSymbol);

  const encodedSymbol = selectedSymbol.replace("/", "%2F");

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

  // Normalize once per fetch
  const initialCandles = useMemo(() => normalizeCandles(candlestickData), [candlestickData]);

  // Optional SMA20 (based on normalized series)
  const lcSma20 = useMemo(() => {
    if (!showIndicators || initialCandles.length < 20) return [];
    const out: { time: number; value: number }[] = [];
    let rolling = 0;
    for (let i = 0; i < initialCandles.length; i++) {
      rolling += initialCandles[i].close;
      if (i >= 20) rolling -= initialCandles[i - 20].close;
      if (i >= 19) out.push({ time: initialCandles[i].time, value: rolling / 20 });
    }
    return out;
  }, [showIndicators, initialCandles]);

  /* ---- chart refs ---- */
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);
  const smaSeriesRef = useRef<any>(null);
  const lastCandleRef = useRef<{ time: number; open: number; high: number; low: number; close: number } | null>(null);
  const resizeObsRef = useRef<ResizeObserver | null>(null);

  // Create chart once per (timeframe OR initial data reset)
  useEffect(() => {
    if (!containerRef.current || initialCandles.length === 0) return;

    let cancelled = false;

    const ensureScript = () =>
      new Promise<void>((resolve, reject) => {
        if (window.LightweightCharts) return resolve();
        const s = document.createElement("script");
        s.src = LW_URL;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = (e) => reject(e);
        document.head.appendChild(s);
      });

    (async () => {
      await ensureScript();
      if (cancelled || !containerRef.current) return;

      // Dispose existing chart if any (switch TF, refetch, etc.)
      if (resizeObsRef.current) {
        resizeObsRef.current.disconnect();
        resizeObsRef.current = null;
      }
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
        candleSeriesRef.current = null;
        smaSeriesRef.current = null;
      }

      const LW = window.LightweightCharts;

      const chart = LW.createChart(containerRef.current, {
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
        layout: { background: { type: "solid", color: "#0b0f14" }, textColor: "#9ca3af" },
        grid: { horzLines: { color: "#111827" }, vertLines: { color: "#111827" } },
        rightPriceScale: { borderVisible: false },
        timeScale: {
          borderVisible: false,
          timeVisible: true,
          secondsVisible: timeframe === "1m",
        },
        localization: { priceFormatter: (p: number) => p.toLocaleString("en-US", { maximumFractionDigits: 8 }) },
        crosshair: { mode: LW.CrosshairMode.Normal },
      });

      const candles = chart.addCandlestickSeries({
        upColor: "#22c55e",
        downColor: "#ef4444",
        borderUpColor: "#22c55e",
        borderDownColor: "#ef4444",
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
      });
      candles.setData(initialCandles);

      let sma: any = null;
      if (lcSma20.length) {
        sma = chart.addLineSeries({ lineWidth: 2, priceLineVisible: false });
        sma.setData(lcSma20);
      }

      chart.timeScale().fitContent();

      // Keep refs
      chartRef.current = chart;
      candleSeriesRef.current = candles;
      smaSeriesRef.current = sma;
      lastCandleRef.current = initialCandles[initialCandles.length - 1];

      // Resize
      const ro = new ResizeObserver(() => {
        if (!containerRef.current || !chartRef.current) return;
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      });
      ro.observe(containerRef.current);
      resizeObsRef.current = ro;
    })();

    return () => {
      cancelled = true;
    };
  }, [timeframe, initialCandles, lcSma20]); // rebuild if TF or fresh data changes

  /* ---- live update: merge priceUpdate into the current candle ---- */
  useEffect(() => {
    const series = candleSeriesRef.current;
    const last = lastCandleRef.current;
    if (!series || !last) return;
    if (!priceUpdate || !priceUpdate.price) return;

    const price = parseFloat(priceUpdate.price);
    if (Number.isNaN(price)) return;

    const nowSec = ensureSeconds(Date.now());
    const bucket = floorToBucket(nowSec, timeframe);

    if (bucket === last.time) {
      // update current candle
      const updated = {
        time: last.time,
        open: last.open,
        high: Math.max(last.high, price),
        low: Math.min(last.low, price),
        close: price,
      };
      series.update(updated);
      lastCandleRef.current = updated;
    } else if (bucket > last.time) {
      // push a new candle (gap-fill if WS is slow)
      const newCandle = {
        time: bucket,
        open: last.close,
        high: price,
        low: price,
        close: price,
      };
      series.update(newCandle);
      lastCandleRef.current = newCandle;
    }
  }, [priceUpdate, timeframe]);

  /* ---------- header helpers ---------- */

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
    return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 8 });
  };

  const formatChange = (change?: string) => {
    if (!change) return "+0.0%";
    const n = parseFloat(change);
    const sign = n >= 0 ? "+" : "";
    return `${sign}${n.toFixed(1)}%`;
  };

  const { color, icon } = getCryptoIcon(selectedSymbol);
  const changeNum = parseFloat(priceUpdate?.priceChange24h || currentCrypto?.priceChange24h || "0");

  /* ---------- render ---------- */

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

      {/* Chart Area */}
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
        ) : initialCandles.length > 0 ? (
          <div ref={containerRef} className="absolute inset-0" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <p className="text-text-secondary">No chart data available</p>
            </div>
          </div>
        )}

        {/* Current price pill */}
        {priceUpdate && initialCandles.length > 0 && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-profit text-white text-xs px-2 py-1 rounded-l font-mono">
            {formatPrice(priceUpdate.price)}
          </div>
        )}
      </div>
    </div>
  );
}


