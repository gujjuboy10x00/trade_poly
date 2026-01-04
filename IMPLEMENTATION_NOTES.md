# Implementation Notes

## Trading Bot Integration

The Python trading bot logic has been converted to TypeScript and integrated into the Next.js application. Here are important notes about the implementation:

### ✅ Completed

1. **Core Bot Logic** - All Python logic converted to TypeScript
2. **Rate Limiting** - Implemented rate limiters for API calls
3. **WebSocket Connections** - Binance and Polymarket WebSocket streams
4. **Market Discovery** - Automatic market slug generation and fetching
5. **Trading Strategy** - Pair-locking and sniper strike logic
6. **Position Tracking** - MongoDB integration for positions and trades
7. **Settlement Watcher** - Automatic P&L calculation on market resolution
8. **API Routes** - Bot control and status endpoints

### ⚠️ Production Requirements

The following components need actual API implementations for production use:

#### 1. Polymarket CLOB Client (`lib/polymarketClient.ts`)

Currently uses mock implementations. You need to:

- **Implement Order Creation**: 
  - Sign orders with your private key using ethers.js
  - Include proper authentication headers (API key, secret, passphrase)
  - Handle L2 API authentication
  - Reference: [Polymarket CLOB API Docs](https://docs.polymarket.com/)

- **Implement Balance Checks**:
  - Query Polygon RPC for MATIC balance
  - Query Polymarket API for USDC balance
  - Use your RPC_URL environment variable

- **Implement Order Cancellation**:
  - Call Polymarket's cancel order endpoint
  - Include proper authentication

#### 2. Order Signing

Orders need to be signed with your private key. The current implementation uses ethers.js but needs:

```typescript
// Example order signing (needs actual Polymarket format)
const orderMessage = {
  token_id: tokenId,
  price: price.toString(),
  size: size.toString(),
  side: 'BUY',
  // ... other required fields
};

const signature = await wallet.signMessage(JSON.stringify(orderMessage));
// Include signature in API request
```

#### 3. API Credentials

The bot supports two authentication methods:

1. **L2 API Credentials** (recommended):
   - `POLY_API_KEY`
   - `POLY_API_SECRET`
   - `POLY_API_PASSPHRASE`

2. **Proxy Wallet** (Magic/Email wallets):
   - `POLYMARKET_PRIVATE_KEY` - Your wallet private key
   - `POLYMARKET_FUNDER` - Your wallet address
   - `signature_type: 1` - Required for proxy wallets

### 🔧 Configuration

All trading parameters are configurable via the Settings page:

- Bankroll
- Risk per trade
- Max open positions
- Daily stop loss/profit goals
- Trade multipliers

### 🚀 Running the Bot

1. **Set Environment Variables**:
   ```env
   POLYMARKET_PRIVATE_KEY=your_private_key
   POLYMARKET_FUNDER=your_wallet_address
   POLY_API_KEY=your_api_key (optional)
   POLY_API_SECRET=your_api_secret (optional)
   POLY_API_PASSPHRASE=your_passphrase (optional)
   RPC_URL=https://polygon-rpc.com
   ```

2. **Start Bot**:
   - Click "Start Bot" on the dashboard
   - Bot will automatically:
     - Connect to Binance WebSocket for BTC prices
     - Connect to Polymarket WebSocket for order books
     - Discover and sync markets
     - Execute trades based on strategy

3. **Monitor**:
   - Dashboard shows real-time stats
   - Positions table shows open positions
   - Recent trades shows trade history

### 🧪 Testing

The bot runs in `DRY_RUN` mode by default when no config is loaded. To test:

1. Start bot (will use default config with `dryRun: true`)
2. Monitor console logs for trade signals
3. No actual orders will be placed
4. Set `dryRun: false` in config for live trading

### 📝 Next Steps

1. **Implement Real API Calls**:
   - Complete `polymarketClient.ts` with actual API implementations
   - Test order creation in testnet first
   - Implement proper error handling

2. **Add Copy Trading**:
   - Monitor traders from database
   - Detect their positions via Polymarket Data API
   - Execute matching trades with configured multipliers

3. **Enhance Monitoring**:
   - Add WebSocket for real-time dashboard updates
   - Implement alerts/notifications
   - Add performance charts

4. **Security**:
   - Never expose private keys in client code
   - Use environment variables only
   - Implement rate limiting on API routes
   - Add request authentication

### 🔒 Security Reminders

- ✅ Private keys stored in environment variables only
- ✅ No secrets in client-side code
- ✅ Input validation on all API routes
- ✅ Rate limiting implemented
- ⚠️ Add API route authentication for production
- ⚠️ Implement request signing for sensitive operations

### 📚 Resources

- [Polymarket API Documentation](https://docs.polymarket.com/)
- [Ethers.js Documentation](https://docs.ethers.org/)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)

