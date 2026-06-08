/* eslint-disable @typescript-eslint/no-explicit-any */
import clientPromise, { dbName } from '@/lib/mongodb';
import AnalyticsCharts from './AnalyticsCharts';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

function serializeValue(v: any): any {
  if (v === null || v === undefined) return v;
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(serializeValue);
  if (typeof v === 'object') {
    // BSON ObjectId — toString() gives the hex string
    if (v._bsontype || v.constructor?.name === 'ObjectId') return v.toString();
    // Plain nested object — recurse so win_loss_detail etc. stay as objects
    const out: any = {};
    for (const [k2, v2] of Object.entries(v)) out[k2] = serializeValue(v2);
    return out;
  }
  return v;
}

function serialize(data: any[]): any[] {
  return data.map(doc => {
    const out: any = {};
    for (const [k, v] of Object.entries(doc)) out[k] = serializeValue(v);
    return out;
  });
}

export default async function AnalyticsPage() {
  let error: string | null = null;
  let accounts: any[] = [];
  let signals: any[] = [];
  let contacts: any[] = [];
  let engagements: any[] = [];
  let intelligence: any[] = [];
  let signalHistory: any[] = [];

  try {
    const client = await clientPromise;
    const db = client.db(dbName);

    const [rawAccounts, rawSignals, rawContacts, rawEngagements, rawIntelligence, rawHistory] =
      await Promise.all([
        db.collection('accounts').find({}).toArray(),
        db.collection('signals').find({}).sort({ detected_at: -1 }).toArray(),
        db.collection('contacts').find({}).toArray(),
        db.collection('engagements').find({}).sort({ date: -1 }).toArray(),
        db.collection('account_intelligence').find({}).toArray(),
        db.collection('signal_history').find({}).toArray(),
      ]);

    accounts     = serialize(rawAccounts);
    signals      = serialize(rawSignals);
    contacts     = serialize(rawContacts);
    engagements  = serialize(rawEngagements);
    intelligence = serialize(rawIntelligence);
    signalHistory = serialize(rawHistory);
  } catch (e: any) {
    error = e.message || 'Failed to fetch analytics data';
  }

  return (
    <div className="flex-1 w-full h-full p-4 md:p-8 flex flex-col min-h-[calc(100vh-4rem)]">
      <div className="flex flex-col space-y-2 mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Market Analytics</h1>
        <p className="text-muted-foreground text-base">
          ICP scoring, signal detection, and account intelligence across {accounts.length} target accounts.
        </p>
      </div>

      {error ? (
        <div className="p-4 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300 rounded-md border border-red-200 dark:border-red-900">
          <h2 className="font-semibold text-lg mb-2">Error</h2>
          <p>{error}</p>
        </div>
      ) : (
        <AnalyticsCharts
          accounts={accounts}
          signals={signals}
          contacts={contacts}
          engagements={engagements}
          intelligence={intelligence}
          signalHistory={signalHistory}
        />
      )}
    </div>
  );
}
