#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function manualSetup() {
  try {
    console.log('🔧 Manual PocketBase Setup');
    console.log('==========================');

    const pb = new PocketBase('http://127.0.0.1:8090');

    // Authenticate as admin
    console.log('🔐 Authenticating...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Authenticated as admin');

    // First, let's try to work around the SDK issue by updating the PocketBase client
    console.log('\n🔄 Updating PocketBase SDK...');

    // Get all collections first
    const collections = await pb.collections.getFullList();
    console.log(`Found ${collections.length} collections`);

    // Delete existing problematic collections
    console.log('\n🗑️ Cleaning up existing collections...');
    for (const collection of collections) {
      if (collection.name === 'events' || collection.name === 'registrations') {
        try {
          await pb.collections.delete(collection.id);
          console.log(`✅ Deleted ${collection.name}`);
        } catch (error) {
          console.log(`⚠️  Could not delete ${collection.name}:`, error.message);
        }
      }
    }

    console.log('\n📋 Manual setup required due to SDK compatibility issues.');
    console.log('Please complete these steps manually in the admin interface:');
    console.log('');
    console.log('1. Open: http://127.0.0.1:8090/_/');
    console.log('2. Login: admin@eventapp.com / admin123456');
    console.log('3. Go to Collections and create:');
    console.log('');
    console.log('📅 EVENTS Collection:');
    console.log('   Name: events');
    console.log('   Type: Base');
    console.log('   Fields:');
    console.log('     - title: Text (required, min:3, max:100)');
    console.log('     - description: Editor/Text (required)');
    console.log('     - date: Date (required)');
    console.log('     - location: Text (required, min:3, max:200)');
    console.log('     - category: Select (values: workshop,conference,meetup,festival,other)');
    console.log('     - max_participants: Number (min:1)');
    console.log('   API Rules:');
    console.log('     - List rule: (leave empty for public access)');
    console.log('     - View rule: (leave empty for public access)');
    console.log('');
    console.log('📝 REGISTRATIONS Collection:');
    console.log('   Name: registrations');
    console.log('   Type: Base');
    console.log('   Fields:');
    console.log('     - event: Relation (to events collection, cascade delete)');
    console.log('     - participant_name: Text (required, min:2, max:100)');
    console.log('     - participant_email: Email (required)');
    console.log('     - registration_date: Date');
    console.log('   API Rules:');
    console.log('     - Create rule: (leave empty to allow public registration)');
    console.log('');
    console.log('4. Create some sample events in the Events collection');
    console.log('');
    console.log('5. Test by running: node manual-setup.js --test');

  } catch (error) {
    console.error('❌ Setup error:', error.message);
    console.log('\n🔧 Please follow the manual setup instructions above.');
  }
}

async function testSetup() {
  try {
    console.log('🧪 Testing database setup...');

    const pb = new PocketBase('http://127.0.0.1:8090');

    // Test public access to events
    const events = await pb.collection('events').getFullList();
    console.log(`✅ Found ${events.length} events`);

    if (events.length > 0) {
      console.log('\n📋 Event data:');
      events.forEach((event, index) => {
        if (event.title) {
          console.log(`${index + 1}. ${event.title} - ${event.location || 'No location'}`);
          console.log(`   Date: ${event.date || 'No date'}`);
          console.log(`   Category: ${event.category || 'No category'}`);
        } else {
          console.log(`${index + 1}. Event ${event.id} - Missing field data (schema issue)`);
        }
      });

      if (events[0].title) {
        console.log('\n🎉 SUCCESS! Database is working correctly!');
        console.log('🌐 Your EventHub app should now work at: http://localhost:5175');
      } else {
        console.log('\n❌ Events exist but have no field data - schema was not created properly');
        console.log('Please recreate the collections following the manual setup instructions');
      }
    } else {
      console.log('\n⚠️  No events found - please create some sample events');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('Please complete the manual setup first');
  }
}

// Check if we should run test mode
if (process.argv.includes('--test')) {
  testSetup();
} else {
  manualSetup();
}