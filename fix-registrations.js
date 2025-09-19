#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function fixRegistrations() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    // Get all collections
    const collections = await pb.collections.getFullList();
    const eventsCollection = collections.find(c => c.name === 'events');
    let registrationsCollection = collections.find(c => c.name === 'registrations');

    if (!eventsCollection) {
      throw new Error('Events collection not found!');
    }

    console.log(`✅ Found events collection: ${eventsCollection.id}`);

    if (!registrationsCollection) {
      console.log('📝 Creating registrations collection...');

      // Create registrations collection
      registrationsCollection = await pb.collections.create({
        name: 'registrations',
        type: 'base',
        schema: [
          {
            name: 'event',
            type: 'relation',
            required: true,
            options: {
              collectionId: eventsCollection.id,
              cascadeDelete: true,
              maxSelect: 1,
              displayFields: ['title']
            }
          },
          {
            name: 'participant_name',
            type: 'text',
            required: true,
            options: {
              min: 2,
              max: 100
            }
          },
          {
            name: 'participant_email',
            type: 'email',
            required: true,
            options: {}
          },
          {
            name: 'registration_date',
            type: 'date',
            required: false,
            options: {}
          }
        ],
        listRule: null, // Only authenticated users can list
        viewRule: null, // Only authenticated users can view
        createRule: '', // Allow anyone to create registrations (public registration)
        updateRule: null, // Only authenticated users can update
        deleteRule: null  // Only authenticated users can delete
      });

      console.log('✅ Registrations collection created:', registrationsCollection.id);
    } else {
      console.log(`✅ Found existing registrations collection: ${registrationsCollection.id}`);

      // Update permissions to allow public registration
      await pb.collections.update(registrationsCollection.id, {
        createRule: '', // Allow anyone to create registrations
        listRule: null,
        viewRule: null,
        updateRule: null,
        deleteRule: null
      });

      console.log('✅ Updated registrations collection permissions');
    }

    // Test registration functionality
    console.log('\n🧪 Testing registration functionality...');

    // Get a sample event to register for
    const events = await pb.collection('events').getFullList({ limit: 1 });

    if (events.length === 0) {
      throw new Error('No events found to test registration');
    }

    const testEvent = events[0];
    console.log(`Testing registration for: ${testEvent.title}`);

    // Test creating a registration as public user (no auth)
    const publicPb = new PocketBase('http://127.0.0.1:8090');

    const testRegistration = {
      event: testEvent.id,
      participant_name: 'Test User',
      participant_email: 'test@example.com',
      registration_date: new Date().toISOString()
    };

    try {
      const registration = await publicPb.collection('registrations').create(testRegistration);
      console.log('✅ Public registration works!', registration.id);

      // Clean up test registration
      await pb.collection('registrations').delete(registration.id);
      console.log('✅ Test registration cleaned up');

    } catch (error) {
      console.error('❌ Registration test failed:', error.message);
      if (error.response?.data) {
        console.error('Error details:', JSON.stringify(error.response.data, null, 2));
      }
      throw error;
    }

    console.log('\n🎉 Registration functionality is working!');
    console.log('🌐 Your EventHub registration should now work at http://localhost:5175');

  } catch (error) {
    console.error('❌ Error fixing registrations:', error.message);
    if (error.response?.data) {
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }

    console.log('\n💡 Manual steps to fix registrations:');
    console.log('1. Go to PocketBase admin: http://127.0.0.1:8090/_/');
    console.log('2. Create "registrations" collection with these fields:');
    console.log('   - event (Relation to events, required, cascade delete)');
    console.log('   - participant_name (Text, required, min:2, max:100)');
    console.log('   - participant_email (Email, required)');
    console.log('   - registration_date (Date, optional)');
    console.log('3. Set API rules:');
    console.log('   - Create rule: "" (empty string - allows public registration)');
    console.log('   - Other rules: keep default');
  }
}

fixRegistrations();