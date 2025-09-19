#!/usr/bin/env node

console.log('🚀 Manual Database Setup Instructions');
console.log('=====================================');
console.log('');
console.log('Since the PocketBase JavaScript SDK has compatibility issues,');
console.log('please follow these manual steps:');
console.log('');
console.log('1. Open PocketBase Admin Interface:');
console.log('   http://127.0.0.1:8090/_/');
console.log('');
console.log('2. Login with:');
console.log('   Email: admin@eventapp.com');
console.log('   Password: admin123456');
console.log('');
console.log('3. Delete any existing "events" and "registrations" collections');
console.log('');
console.log('4. Create "events" collection:');
console.log('   - Click "Collections" → "New collection"');
console.log('   - Name: events');
console.log('   - Type: Base collection');
console.log('   - Add these fields:');
console.log('     * title (Text, required, min: 3, max: 100)');
console.log('     * description (Text, required, min: 10, max: 2000)');
console.log('     * date (Date, required)');
console.log('     * location (Text, required, min: 3, max: 200)');
console.log('     * category (Select, optional, values: conference, workshop, festival, meetup, other)');
console.log('     * max_participants (Number, optional, min: 1)');
console.log('   - API Rules:');
console.log('     * List rule: (empty - allows public listing)');
console.log('     * View rule: (empty - allows public viewing)');
console.log('     * Create rule: (empty - allows anyone to create for testing)');
console.log('     * Update rule: (keep default)');
console.log('     * Delete rule: (keep default)');
console.log('');
console.log('5. Create "registrations" collection:');
console.log('   - Name: registrations');
console.log('   - Type: Base collection');
console.log('   - Add these fields:');
console.log('     * event (Relation, required, collection: events, cascade delete: true)');
console.log('     * participant_name (Text, required, min: 2, max: 100)');
console.log('     * participant_email (Email, required)');
console.log('     * registration_date (Date, optional)');
console.log('   - API Rules:');
console.log('     * List rule: (keep default)');
console.log('     * View rule: (keep default)');
console.log('     * Create rule: (empty - allows public registration)');
console.log('     * Update rule: (keep default)');
console.log('     * Delete rule: (keep default)');
console.log('');
console.log('6. Create sample events manually in the admin interface');
console.log('');
console.log('Then run this script to test the setup:');

const PocketBase = require('pocketbase').default || require('pocketbase');

async function testSetup() {
  try {
    console.log('\n🔍 Testing database connection...');

    const pb = new PocketBase('http://127.0.0.1:8090');

    // Test public access to events
    const events = await pb.collection('events').getFullList();
    console.log(`✅ Found ${events.length} events`);

    if (events.length > 0) {
      console.log('📋 Sample event data:');
      events.slice(0, 2).forEach(event => {
        console.log(`   - ${event.title || 'No title'} at ${event.location || 'No location'}`);
      });

      if (events[0].title) {
        console.log('✅ Events have proper field data!');
        console.log('\n🌐 Your EventHub app should now work at:');
        console.log('   http://localhost:5175');
      } else {
        console.log('❌ Events are missing field data - check collection schema');
      }
    } else {
      console.log('⚠️  No events found - please create some sample events manually');
    }

  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.log('\n🔧 Please complete the manual setup steps above first');
  }
}

if (process.argv.includes('--test')) {
  testSetup();
} else {
  console.log('\nRun with --test flag to test the setup after completing manual steps');
  console.log('Example: node create-manual-data.js --test');
}