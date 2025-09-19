#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

const pb = new PocketBase('http://127.0.0.1:8090');

async function testAdmin() {
  try {
    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated successfully');

    console.log('\n📊 Checking collection schema...');
    const collections = await pb.collections.getFullList();
    const eventsCollection = collections.find(c => c.name === 'events');

    if (eventsCollection) {
      console.log('\n📅 Events collection schema:');
      console.log('ID:', eventsCollection.id);
      console.log('Name:', eventsCollection.name);
      console.log('Type:', eventsCollection.type);
      console.log('Schema fields:');
      eventsCollection.schema.forEach(field => {
        console.log(`  - ${field.name} (${field.type}) required: ${field.required}`);
      });
      console.log('List rule:', eventsCollection.listRule);
      console.log('View rule:', eventsCollection.viewRule);

      console.log('\n🔍 Testing direct admin API call...');
      const adminEvents = await pb.collection('events').getFullList();
      console.log(`Found ${adminEvents.length} events via admin:`);
      adminEvents.forEach((event, index) => {
        console.log(`${index + 1}. ID: ${event.id}`);
        console.log('   Raw event object:', JSON.stringify(event, null, 2));
      });

      console.log('\n🌐 Testing public API call (unauthenticated)...');
      // Create a new unauthenticated client
      const publicPb = new PocketBase('http://127.0.0.1:8090');
      try {
        const publicEvents = await publicPb.collection('events').getFullList();
        console.log(`Found ${publicEvents.length} events via public API:`);
        publicEvents.forEach((event, index) => {
          console.log(`${index + 1}. ID: ${event.id}`);
          console.log('   Raw event object:', JSON.stringify(event, null, 2));
        });
      } catch (error) {
        console.error('❌ Public API error:', error.message);
        console.error('Status:', error.status);
        if (error.response?.data) {
          console.error('Response:', error.response.data);
        }
      }
    }

  } catch (error) {
    console.error('❌ Admin test error:', error.message);
    if (error.response?.data) {
      console.error('Response:', error.response.data);
    }
  }
}

testAdmin();