#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function updateRegistrationsPermissions() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    // Get registrations collection
    const collections = await pb.collections.getFullList();
    const registrationsCollection = collections.find(c => c.name === 'registrations');

    if (!registrationsCollection) {
      throw new Error('Registrations collection not found!');
    }

    console.log('📝 Updating registrations collection permissions...');

    // Update permissions to allow public listing (so event details can show participants)
    await pb.collections.update(registrationsCollection.id, {
      listRule: '', // Allow public listing (so we can show participants)
      viewRule: '', // Allow public viewing (so we can show participant details)
      createRule: '', // Allow anyone to create registrations (public registration)
      updateRule: null, // Only authenticated users can update
      deleteRule: null  // Only authenticated users can delete
    });

    console.log('✅ Registrations collection permissions updated');

    // Test by fetching some registrations
    console.log('\n🧪 Testing public access to registrations...');

    const publicPb = new PocketBase('http://127.0.0.1:8090');

    try {
      const allRegistrations = await publicPb.collection('registrations').getFullList();
      console.log(`✅ Found ${allRegistrations.length} registrations total`);

      if (allRegistrations.length > 0) {
        // Test getting registrations for a specific event
        const events = await publicPb.collection('events').getFullList({ limit: 1 });
        if (events.length > 0) {
          const eventId = events[0].id;
          const eventRegistrations = await publicPb.collection('registrations').getFullList({
            filter: `event = "${eventId}"`
          });
          console.log(`✅ Found ${eventRegistrations.length} registrations for event: ${events[0].title}`);

          if (eventRegistrations.length > 0) {
            console.log('✅ Sample participant:', eventRegistrations[0].participant_name);
          }
        }
      } else {
        console.log('⚠️  No registrations found - register for an event to test');
      }

      console.log('\n🎉 Participant listing should now work in event details!');
      console.log('🌐 Check http://localhost:5175 → click on an event → participants should be visible');

    } catch (error) {
      console.error('❌ Failed to access registrations:', error.message);
      throw error;
    }

  } catch (error) {
    console.error('❌ Error updating permissions:', error.message);
    if (error.response?.data) {
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

updateRegistrationsPermissions();