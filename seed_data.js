const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function seed() {
  const uri = process.env.Mongodb_URI;
  const dbName = process.env.Mongodb_Database_name;

  if (!uri || !dbName) {
    console.error("Missing Mongodb_URI or Mongodb_Database_name in .env.local");
    process.exit(1);
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log("Connected to database...");
    const db = client.db(dbName);

    // 1. Update Accounts with ICP & Market Strategy Data
    const accounts = await db.collection('accounts').find({}).toArray();
    console.log(`Updating ${accounts.length} accounts with ICP data...`);
    
    for (const account of accounts) {
      // Randomly generate missing fields
      const in_market_score = Math.floor(Math.random() * 40) + 60; // 60-100
      const segments = ['Enterprise', 'Mid-Market', 'Strategic'];
      const segment = segments[Math.floor(Math.random() * segments.length)];
      const histories = ['Won - Competitive Displacement', 'Lost - Pricing', 'Lost - Timing', 'No Decision', 'Active Opportunity'];
      const win_loss_history = histories[Math.floor(Math.random() * histories.length)];
      
      await db.collection('accounts').updateOne(
        { _id: account._id },
        { 
          $set: { 
            in_market_score, 
            segment, 
            win_loss_history,
            updated_at: new Date()
          } 
        }
      );
    }

    // 2. Update Contacts with Account Intelligence Data
    const contacts = await db.collection('contacts').find({}).toArray();
    console.log(`Updating ${contacts.length} contacts with Account Intelligence data...`);
    
    for (const contact of contacts) {
      const roles = ['Champion', 'Economic Buyer', 'Technical Evaluator', 'End User', 'Legal/Procurement'];
      const buying_role = roles[Math.floor(Math.random() * roles.length)];
      
      const influences = ['High', 'Medium', 'Low'];
      const influence_level = influences[Math.floor(Math.random() * influences.length)];

      await db.collection('contacts').updateOne(
        { _id: contact._id },
        { 
          $set: { 
            buying_role,
            influence_level,
            updated_at: new Date()
          } 
        }
      );
    }

    // 3. Seed Signals Data (Signal Detection)
    console.log("Seeding signals data...");
    await db.collection('signals').deleteMany({}); // clear old signals
    
    const signalTypes = [
      'Intent Surge', 
      'Hiring Spree', 
      'Funding Round', 
      'Executive Leadership Change', 
      'Tech Stack Change'
    ];
    
    const signals = [];
    for (const account of accounts) {
      // Generate 2-4 signals per account
      const numSignals = Math.floor(Math.random() * 3) + 2;
      for (let i = 0; i < numSignals; i++) {
        const type = signalTypes[Math.floor(Math.random() * signalTypes.length)];
        signals.push({
          account_id: account._id,
          company_name: account.name,
          signal_type: type,
          description: `Detected a recent ${type.toLowerCase()} event indicating potential buying readiness.`,
          score_impact: Math.floor(Math.random() * 15) + 5,
          detected_at: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000), // past 30 days
        });
      }
    }
    
    if (signals.length > 0) {
      await db.collection('signals').insertMany(signals);
    }

    // 4. Seed Engagements Data (Account Intelligence)
    console.log("Seeding engagements data...");
    await db.collection('engagements').deleteMany({}); // clear old engagements
    
    const engagementTypes = ['Email Click', 'Website Visit', 'Demo Attended', 'Content Download', 'Event Met'];
    const engagements = [];
    
    for (const contact of contacts) {
      const numEngagements = Math.floor(Math.random() * 4) + 1;
      for (let i = 0; i < numEngagements; i++) {
        const type = engagementTypes[Math.floor(Math.random() * engagementTypes.length)];
        engagements.push({
          contact_id: contact._id,
          account_id: contact.account_id,
          contact_name: contact.name,
          engagement_type: type,
          details: `Contact engaged via ${type} channel.`,
          engaged_at: new Date(Date.now() - Math.floor(Math.random() * 60) * 24 * 60 * 60 * 1000), // past 60 days
        });
      }
    }
    
    if (engagements.length > 0) {
      await db.collection('engagements').insertMany(engagements);
    }

    console.log("Database seeding completed successfully!");
    
  } catch (error) {
    console.error("Error seeding database:", error);
  } finally {
    await client.close();
  }
}

seed();
