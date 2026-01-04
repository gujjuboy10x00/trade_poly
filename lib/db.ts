import { MongoClient, Db, Collection } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const options = {};

if (!process.env.MONGODB_URI && process.env.NODE_ENV !== 'production') {
  console.warn('Warning: MONGODB_URI not set. Using default localhost URI for build.');
}

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === 'development') {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options);
    globalWithMongo._mongoClientPromise = client.connect();
  }
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db('polymarket');
}

export interface Trader {
  _id?: string;
  address: string;
  name?: string;
  multiplier: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  stats?: {
    totalTrades: number;
    winRate: number;
    totalPnL: number;
  };
}

export interface Position {
  _id?: string;
  traderAddress: string;
  marketSlug: string;
  tokenId: string;
  side: 'Up' | 'Down';
  entryPrice: number;
  shares: number;
  risk: number;
  status: 'open' | 'closed' | 'settled';
  pnl?: number;
  roi?: number;
  createdAt: Date;
  closedAt?: Date;
  type: 'SNIPE' | 'PAIR-LOCK' | 'COPY';
}

export interface Trade {
  _id?: string;
  traderAddress: string;
  marketSlug: string;
  tokenId: string;
  side: 'Up' | 'Down';
  entryPrice: number;
  shares: number;
  exitPrice?: number;
  pnl: number;
  roi: number;
  result: 'WIN' | 'LOSS';
  type: 'SNIPE' | 'PAIR-LOCK' | 'COPY';
  timestamp: Date;
}

export interface BotConfig {
  _id?: string;
  bankroll: number;
  riskPerTrade: number;
  tradeMultiplier: number;
  maxOpenPositions: number;
  maxTotalExposurePct: number;
  dailyStopLoss: number;
  dailyProfitGoal: number;
  isActive: boolean;
  updatedAt: Date;
}

export async function getTradersCollection(): Promise<Collection<Trader>> {
  const db = await getDb();
  return db.collection<Trader>('traders');
}

export async function getPositionsCollection(): Promise<Collection<Position>> {
  const db = await getDb();
  return db.collection<Position>('positions');
}

export async function getTradesCollection(): Promise<Collection<Trade>> {
  const db = await getDb();
  return db.collection<Trade>('trades');
}

export async function getConfigCollection(): Promise<Collection<BotConfig>> {
  const db = await getDb();
  return db.collection<BotConfig>('config');
}

