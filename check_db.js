const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function run() {
  const uri = process.env.Mongodb_URI;
  const dbName = process.env.Mongodb_Database_name;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const collections = await db.listCollections().toArray();
    console.log("Collections:", collections.map(c => c.name));

    for (let c of collections) {
      console.log(`\n--- Collection: ${c.name} ---`);
      const doc = await db.collection(c.name).findOne({});
      console.log(JSON.stringify(doc, null, 2));
    }
  } finally {
    await client.close();
  }
}

run().catch(console.dir);
