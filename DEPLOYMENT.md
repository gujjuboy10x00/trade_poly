# Deployment Guide for Vercel

This guide will walk you through deploying your Polymarket Copy Trading Dashboard to Vercel.

## Prerequisites

1. **GitHub Account** - Your code should be in a GitHub repository
2. **Vercel Account** - Sign up at [vercel.com](https://vercel.com) (free tier works)
3. **MongoDB Database** - Set up MongoDB Atlas (free tier available)

## Step 1: Prepare Your Repository

1. Make sure all your code is committed and pushed to GitHub:
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

## Step 2: Set Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account and cluster
3. Create a database user (remember username and password)
4. Whitelist IP addresses (add `0.0.0.0/0` for Vercel)
5. Get your connection string:
   - Click "Connect" → "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database password

## Step 3: Deploy to Vercel

1. **Import Project**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Select the repository

2. **Configure Project**
   - Framework Preset: **Next.js** (auto-detected)
   - Root Directory: `./` (default)
   - Build Command: `npm run build` (default)
   - Output Directory: `.next` (default)
   - Install Command: `npm install` (default)

3. **Add Environment Variables**
   
   Click "Environment Variables" and add the following:

   ```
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
   
   TRADE_RATE_LIMIT=60
   GENERAL_RATE_LIMIT=15
   
   NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
   ```

   **Important**: 
   - Replace all placeholder values with your actual credentials
   - For `NEXT_PUBLIC_APP_URL`, use your Vercel deployment URL (you can update this after first deployment)

4. **Deploy**
   - Click "Deploy"
   - Wait for build to complete (usually 2-3 minutes)
   - Your app will be live at `https://your-project.vercel.app`

## Step 4: Post-Deployment

1. **Update NEXT_PUBLIC_APP_URL**
   - After deployment, go to Settings → Environment Variables
   - Update `NEXT_PUBLIC_APP_URL` with your actual Vercel URL
   - Redeploy (or wait for automatic redeploy)

2. **Verify Deployment**
   - Visit your Vercel URL
   - Check that the dashboard loads
   - Test adding a trader
   - Verify MongoDB connection

## Step 5: Set Up Custom Domain (Optional)

1. Go to your project settings in Vercel
2. Click "Domains"
3. Add your custom domain
4. Follow DNS configuration instructions

## Troubleshooting

### Build Fails

- Check build logs in Vercel dashboard
- Ensure all environment variables are set
- Verify `package.json` has correct dependencies
- Check TypeScript errors locally first

### Database Connection Issues

- Verify MongoDB connection string is correct
- Check IP whitelist includes Vercel IPs
- Ensure database user has correct permissions
- Test connection string locally first

### API Routes Not Working

- Check environment variables are set correctly
- Verify MongoDB URI is accessible
- Check Vercel function logs for errors
- Ensure API routes are in `app/api/` directory

### Environment Variables Not Loading

- Make sure variables are set for "Production" environment
- Redeploy after adding new variables
- Check variable names match exactly (case-sensitive)

## Continuous Deployment

Vercel automatically deploys on every push to your main branch:

1. Make changes locally
2. Commit and push to GitHub
3. Vercel automatically builds and deploys
4. Your changes go live in ~2-3 minutes

## Monitoring

- **Logs**: View function logs in Vercel dashboard
- **Analytics**: Enable Vercel Analytics in project settings
- **Alerts**: Set up deployment notifications

## Security Best Practices

1. **Never commit `.env` files** - Already in `.gitignore`
2. **Use Vercel Environment Variables** - Never hardcode secrets
3. **Rotate API keys regularly** - Update in Vercel dashboard
4. **Enable Vercel Security Headers** - Configure in `next.config.js`
5. **Use MongoDB IP Whitelist** - Restrict to Vercel IPs if possible

## Cost Considerations

- **Vercel Free Tier**: 
  - 100GB bandwidth/month
  - Unlimited requests
  - Perfect for small to medium projects

- **MongoDB Atlas Free Tier**:
  - 512MB storage
  - Shared cluster
  - Sufficient for development/testing

For production with high traffic, consider upgrading to paid tiers.

## Support

- Vercel Docs: https://vercel.com/docs
- MongoDB Atlas Docs: https://docs.atlas.mongodb.com
- Next.js Docs: https://nextjs.org/docs

