# Overview

This is a comprehensive cryptocurrency trading platform built with React and Express.js. The application provides a full-featured trading interface with real-time price updates, order management, portfolio tracking, and WebSocket-powered live data feeds. It simulates a professional trading environment with features like order books, charts, watchlists, and various order types.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React with TypeScript** - Modern component-based UI with type safety
- **Vite** - Fast development build tool with hot module replacement
- **Wouter** - Lightweight client-side routing
- **TanStack Query** - Server state management with caching and background updates
- **Tailwind CSS** - Utility-first styling framework
- **shadcn/ui** - Pre-built component library with Radix UI primitives
- **Recharts** - Chart visualization for trading data

## Backend Architecture
- **Express.js** - RESTful API server with TypeScript
- **WebSocket Server** - Real-time data streaming for price updates and order book
- **In-Memory Storage** - Development storage layer with interface for easy database integration
- **Drizzle ORM** - Type-safe database toolkit configured for PostgreSQL

## Data Management
- **Database Schema** - Comprehensive tables for users, cryptocurrencies, orders, portfolios, and watchlists
- **Real-time Updates** - WebSocket connections broadcast price changes and order book updates
- **Query Caching** - Client-side caching with automatic invalidation and background refetching
- **Type Safety** - Shared schema types between frontend and backend using Zod validation
- **Centralized State** - Trading context provider ensures synchronized state across all components

## Trading Features
- **Order Management** - Support for market, limit, and bot execution orders with comprehensive risk management
- **Take Profit/Stop Loss** - Advanced TP/SL functionality with percentage-based, price-based, and trailing stop options
- **Risk Management** - Integrated TP/SL controls available for all order types including bot executions
- **Portfolio Tracking** - Real-time balance calculations and P&L tracking
- **Watchlist System** - Customizable cryptocurrency monitoring
- **Order Book** - Live bid/ask data with depth visualization
- **Price Charts** - Candlestick charts with multiple timeframes
- **Live Data Feed** - WebSocket-powered real-time price updates
- **Crypto Screener** - Advanced filtering and sorting of cryptocurrencies with real-time data
  - Search by symbol or name
  - Filter by gainers/losers
  - Sort by price, volume, change, and other metrics
  - Quick watchlist management and trading access
  - Advanced filters for volume thresholds
- **Automated Trading Bots** - Two-tier bot system with creation and execution separation
  - **Creation Hub**: Dedicated Bots tab for creating and configuring trading bots with full parameter control
  - **Execution Interface**: Trading form features bot dropdown for selecting and executing existing bots
  - **Clean Separation**: Bot creation in Bots tab, bot execution in trading interface for optimal workflow

  - Grid Bot: Buy low, sell high within price ranges
  - DCA Bot: Dollar-cost averaging at regular intervals
  - RSI Bot: Trade based on RSI overbought/oversold levels
  - MACD Bot: Trade on MACD crossover signals
  - Momentum Bot: Follow price momentum using MACD
  - EMA Bot: EMA crossover entry strategy with TP/SL exits - buys when Fast EMA crosses above Slow EMA with both above Long EMA, exits only via TP/SL, runs continuously until cancelled
  - Real-time bot execution engine with automatic order placement
  - Bot performance tracking and statistics

## Development Setup
- **Monorepo Structure** - Shared types and utilities between client and server
- **Hot Reloading** - Development server with automatic restart and browser refresh
- **TypeScript Configuration** - Strict type checking with path mapping for clean imports
- **Build Process** - Separate client and server builds with optimized production bundles
- **Context Architecture** - React Context API for shared trading state management

## Recent Changes (August 2025)
- **Fixed Cryptocurrency Selection**: Resolved critical issue where clicking cryptocurrencies in watchlist didn't update trading interface
- **Implemented Trading Context**: Created centralized state management using React Context to replace individual hook instances
- **Enhanced User Experience**: Cryptocurrency selection now instantly updates across trading form, charts, and bot integration
- **Improved State Synchronization**: All trading components now share unified state preventing conflicts between multiple hook instances
- **Restructured Bot System**: Separated bot creation (Bots tab) from bot execution (trading form dropdown) for cleaner workflow and better user experience
- **Added Take Profit/Stop Loss**: Comprehensive TP/SL functionality with percentage-based and price-based options for all order types
- **Integrated Trailing Stops**: Trailing stop functionality integrated into stop loss dropdown for streamlined risk management
- **Simplified Order Types**: Removed stop orders, keeping only Market, Limit, and Bot execution with TP/SL available for all types
- **Enhanced EMA Bot Strategy**: Clarified EMA bot to use crossover signals for entry only, with exits controlled by TP/SL settings for continuous operation
- **Fixed UI Scrolling Issues**: Added proper overflow handling to both Bots tab main content and bot creation dialog for optimal user experience
- **Added Navigation to Bots Page**: Integrated sidebar navigation to Bots page for consistent user experience across all sections
- **Implemented Settings Modal**: Added functional settings dialog with theme, notifications, sound, and auto-refresh controls
- **Fixed Limit Price Interface**: Resolved auto-updating placeholder issue in limit order price field, now shows static placeholder with market price reference
- **Enhanced Order Book**: Fixed real-time WebSocket updates with dynamic bid/ask data that reflects current market prices and realistic trading depth
- **Improved Screener Filter Organization**: Separated basic filtering (Filters button) from advanced technical analysis (Technical button) to eliminate duplicate information and improve user experience
- **Added EMA 200 Support**: Implemented comprehensive EMA 200 functionality including schema updates, technical indicator calculations, screener column display, and advanced filtering options
- **Fixed Screener Navigation**: Resolved trade button navigation issue to properly route from screener to trading interface with selected cryptocurrency
- **Enhanced Watchlist Integration**: Added direct watchlist management functionality within screener results with visual feedback
- **Consolidated Advanced Filters**: Unified screener filters into single "Advanced Filters" interface with custom RSI inputs and separate EMA controls for improved organization
- **Fixed Table Layout Issues**: Resolved critical responsive table layout problem where toggling advanced filters caused column stacking by implementing explicit CSS grid template columns with fixed minimum widths
- **Enhanced Screener Timeframes**: Added 5m and 1hr percentage change columns with proper color coding to provide comprehensive short-term price movement insights
- **Optimized Column Layout**: Simplified table structure by removing MACD and EMA display columns while maintaining filtering functionality, achieving perfect column alignment with 9 base columns (10 with RSI when filters enabled)
- **Improved Data Schema**: Extended cryptocurrency schema with priceChange5m and priceChange1h fields, updated storage layer with realistic sample data across all timeframes
- **Resolved Column Alignment Issues**: Fixed persistent header-to-data misalignment by implementing consistent left-hand side text alignment across all columns, eliminating spacing discrepancies and achieving perfect visual column positioning
- **COMPLETED: Fixed Chart Loading Issues**: Resolved critical Vite development server routing conflicts that prevented chart data from loading properly
- **Implemented Candlestick Charts**: Successfully replaced line charts with professional candlestick visualization featuring green/red bars, high/low wicks, and enhanced OHLC tooltips
- **Fixed API URL Encoding**: Solved cryptocurrency symbol encoding issues (BTC/USDT → BTC%2FUSDT) that caused API routing failures
- **Enhanced Chart Features**: Added real-time 30-second refresh, 101 data point history, and comprehensive OHLC tooltip information for professional trading analysis


# External Dependencies

## Database
- **Neon Database** - Serverless PostgreSQL database (configured via `@neondatabase/serverless`)
- **Drizzle Kit** - Database migrations and schema management

## UI Framework
- **Radix UI** - Comprehensive primitive components for accessible UI elements
- **Lucide React** - Icon library for consistent iconography
- **Embla Carousel** - Touch-friendly carousel component

## Development Tools
- **Replit Integration** - Runtime error overlay and cartographer for development environment
- **PostCSS** - CSS processing with Tailwind integration
- **ESBuild** - Fast bundling for production server builds

## Real-time Communication
- **WebSocket (ws)** - Native WebSocket implementation for real-time data streaming
- **Custom WebSocket Hooks** - React hooks for managing WebSocket connections and data

## Data Visualization
- **Recharts** - React charting library for trading charts and visualizations
- **Date-fns** - Date manipulation and formatting utilities

## Form Management
- **React Hook Form** - Form state management with validation
- **Hookform Resolvers** - Integration with Zod for form validation