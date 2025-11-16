// MongoDB Integration (Optional)
// Install: npm install mongodb
// Add to .env.local: MONGODB_URI=your_connection_string

// Optional MongoDB - only imports if package is installed
let MongoClient: any;
try {
  MongoClient = require('mongodb').MongoClient;
} catch (e) {
  console.log('MongoDB not installed - using localStorage only');
}

let client: any = null;
let clientPromise: Promise<any> | null = null;

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || 'lingobridge';

if (!MONGODB_URI) {
  console.warn('MongoDB URI not configured. Using localStorage only.');
}

function getMongoClient(): Promise<any> {
  if (!MONGODB_URI) {
    throw new Error('MongoDB URI not configured');
  }

  if (!MongoClient) {
    throw new Error('MongoDB package not installed');
  }

  if (clientPromise) {
    return clientPromise;
  }

  client = new MongoClient(MONGODB_URI);
  clientPromise = client.connect();
  
  return clientPromise!;
}

export async function saveMessageToMongo(roomId: string, message: any) {
  try {
    const client = await getMongoClient();
    const db = client.db(MONGODB_DB);
    const collection = db.collection('messages');
    
    await collection.insertOne({
      roomId,
      ...message,
      createdAt: new Date(),
    });
    
    return { success: true };
  } catch (error) {
    console.error('MongoDB save error:', error);
    return { success: false, error };
  }
}

export async function getMessagesFromMongo(roomId: string) {
  try {
    const client = await getMongoClient();
    const db = client.db(MONGODB_DB);
    const collection = db.collection('messages');
    
    const messages = await collection
      .find({ roomId })
      .sort({ createdAt: 1 })
      .toArray();
    
    return { success: true, messages };
  } catch (error) {
    console.error('MongoDB fetch error:', error);
    return { success: false, messages: [] };
  }
}

export async function deleteRoomMessages(roomId: string) {
  try {
    const client = await getMongoClient();
    const db = client.db(MONGODB_DB);
    const collection = db.collection('messages');
    
    await collection.deleteMany({ roomId });
    
    return { success: true };
  } catch (error) {
    console.error('MongoDB delete error:', error);
    return { success: false, error };
  }
}
