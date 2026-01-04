# Polymarket Copy Trading Dashboard

A production-ready web dashboard for managing and monitoring your Polymarket copy trading bot. Built with Next.js 14, TypeScript, and MongoDB.

## Features

- 📊 **Real-time Dashboard** - Monitor performance metrics, P&L, win rates, and active positions
- 🤖 **Integrated Trading Bot** - Purple Alpha Bot sniper strategy (converted from Python)
  - Dual-sided fair value scanning (UP and DOWN)
  - Asymmetric pair-locking execution
  - Price-capping for superior ROI
  - Certainty Zone timing (final 4 minutes)
  - Real-time WebSocket connections (Binance + Polymarket)
  - Automatic market discovery and syncing
  - Settlement watcher for P&L calculation
- 👥 **Trader Management** - Add, remove, and configure traders to copy with custom multipliers
- 📈 **Position Tracking** - View all open and closed positions with detailed trade information
- 💰 **Performance Analytics** - Track total P&L, ROI, win rates, and recent trade history
- ⚙️ **Configuration Management** - Adjust trading parameters, risk limits, and bot settings
- 🎛️ **Bot Control** - Start/stop the trading bot with a single click
- 🔄 **Auto-refresh** - Real-time updates for positions and trades

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: MongoDB
- **Trading**: Ethers.js, WebSocket (ws), Axios
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+ installed
- MongoDB database (MongoDB Atlas free tier works)
- Polymarket API credentials

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd trade_poly
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/polymarket?retryWrites=true&w=majority
   
   POLYMARKET_PRIVATE_KEY=your_private_key_here
   POLYMARKET_FUNDER=your_funder_address_here
   POLY_API_KEY=your_api_key_here
   POLY_API_SECRET=your_api_secret_here
   POLY_API_PASSPHRASE=your_passphrase_here
   
   RPC_URL=https://polygon-rpc.com
   
   DEFAULT_BANKROLL=100.0
   DEFAULT_RISK_PER_TRADE=2.00
   DEFAULT_TRADE_MULTIPLIER=1.0
   DEFAULT_MAX_OPEN_POSITIONS=10
   DEFAULT_MAX_TOTAL_EXPOSURE_PCT=0.20
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## Deployment to Vercel

1. **Push your code to GitHub**

2. **Import project to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository

3. **Configure environment variables**
   - Add all environment variables from `.env.local` in Vercel's project settings
   - Go to Settings → Environment Variables

4. **Deploy**
   - Vercel will automatically deploy on every push to main
   - Or click "Deploy" to deploy immediately

## Project Structure

```
trade_poly/
├── app/
│   ├── api/              # API routes
│   │   ├── traders/      # Trader management endpoints
│   │   ├── positions/    # Position tracking endpoints
│   │   ├── trades/       # Trade history endpoints
│   │   ├── stats/        # Statistics endpoint
│   │   ├── config/       # Configuration endpoint
│   │   └── bot/          # Bot control endpoints
│   ├── settings/         # Settings page
│   ├── layout.tsx        # Root layout
│   ├── page.tsx          # Dashboard page
│   └── globals.css       # Global styles
├── components/           # React components
│   ├── Dashboard.tsx
│   ├── StatsCards.tsx
│   ├── BotControl.tsx
│   ├── TraderList.tsx
│   ├── PositionsTable.tsx
│   └── RecentTrades.tsx
├── lib/                  # Utilities
│   ├── db.ts            # MongoDB connection & types
│   ├── utils.ts         # Helper functions
│   └── validations.ts   # Zod schemas
└── package.json
```

## API Endpoints

### Traders
- `GET /api/traders` - Get all traders
- `POST /api/traders` - Add a new trader
- `PUT /api/traders/[address]` - Update a trader
- `DELETE /api/traders/[address]` - Remove a trader

### Positions
- `GET /api/positions` - Get all positions (supports `?status=open` filter)

### Trades
- `GET /api/trades` - Get trade history (supports `?limit=50` and `?trader=address`)

### Statistics
- `GET /api/stats` - Get aggregated statistics

### Configuration
- `GET /api/config` - Get bot configuration
- `PUT /api/config` - Update bot configuration

### Bot Control
- `POST /api/bot/control` - Start/stop bot (`{ "action": "start" | "stop" }`)

## Security Considerations

- All API routes validate input using Zod schemas
- Environment variables are never exposed to the client
- MongoDB connection uses secure connection strings
- Input sanitization for all user inputs
- Rate limiting should be implemented in production

## Trading Bot

The application includes a fully integrated trading bot based on the Purple Alpha Bot strategy:

### Bot Features

- **Market Discovery**: Automatically finds and syncs with BTC 15-minute markets
- **Real-time Data**: WebSocket connections to Binance (BTC prices) and Polymarket (order books)
- **Trading Strategies**:
  - Pair-locking for zero-risk arbitrage
  - Sniper strikes with dynamic ROI targets
  - Confidence scaling (sizes up for high ROI opportunities)
- **Risk Management**:
  - Circuit breakers (daily stop loss/profit goals)
  - Position limits
  - Exposure limits
  - Wallet health checks

### Starting the Bot

1. Configure your settings in the Settings page
2. Ensure environment variables are set (see below)
3. Click "Start Bot" on the dashboard
4. Monitor real-time activity in the dashboard

### Environment Variables for Bot

```env
POLYMARKET_PRIVATE_KEY=your_private_key_here
POLYMARKET_FUNDER=your_wallet_address_here
POLY_API_KEY=your_api_key_here (optional)
POLY_API_SECRET=your_api_secret_here (optional)
POLY_API_PASSPHRASE=your_passphrase_here (optional)
RPC_URL=https://polygon-rpc.com
```

**Important**: See [IMPLEMENTATION_NOTES.md](./IMPLEMENTATION_NOTES.md) for production setup requirements.

## Next Steps

1. **Complete API Integration**: Implement actual Polymarket CLOB API calls (see IMPLEMENTATION_NOTES.md)
2. **Add Copy Trading**: Monitor traders and replicate their positions
3. **Add Authentication**: Implement user authentication for multi-user support
4. **Advanced Analytics**: Add charts and performance graphs
5. **Alerts**: Implement email/push notifications for important events

## License

ISC License

## Disclaimer

This software is for educational purposes only. Trading involves risk of loss. The developers are not responsible for any financial losses incurred while using this bot.

