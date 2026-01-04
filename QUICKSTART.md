# Quick Start Guide

Get your Polymarket Copy Trading Dashboard up and running in 5 minutes.

## 1. Install Dependencies

```bash
npm install
```

## 2. Set Up Environment Variables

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

## 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 4. Add Your First Trader

1. Click "Add Trader" on the dashboard
2. Enter a wallet address (e.g., from Polymarket leaderboard)
3. Set a multiplier (1.0 = same size, 2.0 = double size)
4. Click "Add"

## 5. Configure Trading Settings

1. Navigate to Settings page
2. Adjust bankroll, risk per trade, and other parameters
3. Click "Save Settings"

## 6. Start the Bot

1. Click "Start Bot" on the dashboard
2. Monitor positions and trades in real-time

## Next Steps

- **Connect Trading Bot**: Integrate with your actual trading bot backend
- **Deploy to Vercel**: Follow [DEPLOYMENT.md](./DEPLOYMENT.md)
- **Add More Traders**: Find top performers on Polymarket leaderboard

## Troubleshooting

### MongoDB Connection Error
- Verify your MongoDB URI is correct
- Check IP whitelist includes your IP
- Ensure database user has correct permissions

### API Errors
- Check all environment variables are set
- Verify Polymarket API credentials
- Check browser console for errors

### Build Errors
- Run `npm install` again
- Delete `node_modules` and `.next` folders, then reinstall
- Check Node.js version (requires 18+)

## Getting Help

- Check [README.md](./README.md) for detailed documentation
- Review [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment help
- Check browser console and Vercel logs for errors

