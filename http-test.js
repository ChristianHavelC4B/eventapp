#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function testHTTP() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    // First, let's fix collection permissions
    console.log('\n🔓 Setting proper permissions...');
    const collections = await pb.collections.getFullList();
    const eventsCollection = collections.find(c => c.name === 'events');

    if (eventsCollection) {
      await pb.collections.update(eventsCollection.id, {
        listRule: '',
        viewRule: '',
        createRule: null,
        updateRule: null,
        deleteRule: null
      });
      console.log('✅ Events collection permissions updated');
    }

    // Now try to create a simple event with direct approach
    console.log('\n📝 Testing direct event creation...');

    const eventData = {
      title: 'Test Event',
      description: 'This is a test event',
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Just date part
      location: 'Test Location',
      category: 'workshop',
      max_participants: 10
    };

    console.log('Creating event with data:', JSON.stringify(eventData, null, 2));

    const createdEvent = await pb.collection('events').create(eventData);
    console.log('✅ Event created:', JSON.stringify(createdEvent, null, 2));

    // Now test retrieving it
    console.log('\n🔍 Testing event retrieval...');
    const retrievedEvent = await pb.collection('events').getOne(createdEvent.id);
    console.log('✅ Event retrieved:', JSON.stringify(retrievedEvent, null, 2));

    // Test public API access
    console.log('\n🌐 Testing public API access...');
    const publicPb = new PocketBase('http://127.0.0.1:8090');
    const publicEvents = await publicPb.collection('events').getFullList();
    console.log('✅ Public events:', JSON.stringify(publicEvents, null, 2));

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response?.data) {
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
    console.error('Full error:', error);
  }
}

testHTTP();