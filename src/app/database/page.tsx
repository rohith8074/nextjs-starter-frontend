import clientPromise, { dbName } from '@/lib/mongodb';
import DatabaseView from './DatabaseView';

export const revalidate = 0; // Disable cache so it always fetches fresh data
export const dynamic = 'force-dynamic';

export default async function DatabasePage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const collectionsData: Record<string, any[]> = {};
  let error: string | null = null;

  try {
    const client = await clientPromise;
    const db = client.db(dbName);
    
    const collections = await db.listCollections().toArray();
    
    // Sort collections alphabetically
    collections.sort((a, b) => a.name.localeCompare(b.name));

    for (const collection of collections) {
      const colName = collection.name;
      const docs = await db.collection(colName).find({}).limit(50).toArray();

      // Serialize objects (like ObjectId, Date) to string for Client Component
      collectionsData[colName] = docs.map(doc => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const parsedDoc: any = {};
        for (const [key, val] of Object.entries(doc)) {
          if (val === null || val === undefined) {
            parsedDoc[key] = val;
          } else if (val instanceof Date) {
            parsedDoc[key] = val.toISOString();
          } else if (typeof val === 'object' && val.toString) {
            if (Array.isArray(val)) {
              // try to parse items in array
              parsedDoc[key] = val.map(item => typeof item === 'object' && item?.toString ? item.toString() : item);
            } else {
              // could be ObjectId or other object
              parsedDoc[key] = val.toString();
            }
          } else {
            parsedDoc[key] = val;
          }
        }
        return parsedDoc;
      });
    }
  } catch (e: unknown) {
    error = (e instanceof Error ? e.message : null) || 'Failed to connect to the database.';
  }

  return (
    <div className="flex-1 w-full h-full p-4 md:p-8 flex flex-col min-h-[calc(100vh-4rem)]">
      <div className="flex flex-col space-y-2 mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Database Explorer</h1>
        <p className="text-muted-foreground text-base">
          Explore the collections and documents currently stored in your MongoDB database.
        </p>
      </div>
      
      {error ? (
        <div className="p-4 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300 rounded-md border border-red-200 dark:border-red-900">
          <h2 className="font-semibold text-lg mb-2">Connection Error</h2>
          <p>{error}</p>
        </div>
      ) : (
        <DatabaseView collectionsData={collectionsData} />
      )}
    </div>
  );
}
