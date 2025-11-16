import { NextRequest, NextResponse } from 'next/server';

// Optional MongoDB integration - disabled by default
// Uncomment below and install mongodb package if you want database persistence
// import { saveMessageToMongo, getMessagesFromMongo } from '@/lib/mongodb';

const MONGODB_ENABLED = false; // Set to true if MongoDB is installed and configured

// Save message endpoint
export async function POST(request: NextRequest) {
  try {
    const { roomId, message } = await request.json();

    if (!roomId || !message) {
      return NextResponse.json(
        { error: 'Missing roomId or message' },
        { status: 400 }
      );
    }

    // Save to MongoDB if available
    if (MONGODB_ENABLED) {
      // await saveMessageToMongo(roomId, message);
      console.log('MongoDB save would happen here');
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Save message error:', error);
    return NextResponse.json(
      { error: 'Failed to save message' },
      { status: 500 }
    );
  }
}

// Get messages endpoint
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get('roomId');

    if (!roomId) {
      return NextResponse.json(
        { error: 'Missing roomId' },
        { status: 400 }
      );
    }

    // Get from MongoDB if available
    if (MONGODB_ENABLED) {
      // const result = await getMessagesFromMongo(roomId);
      // return NextResponse.json(result);
      console.log('MongoDB fetch would happen here');
    }

    return NextResponse.json({ success: true, messages: [] });
  } catch (error) {
    console.error('Get messages error:', error);
    return NextResponse.json(
      { error: 'Failed to get messages' },
      { status: 500 }
    );
  }
}
