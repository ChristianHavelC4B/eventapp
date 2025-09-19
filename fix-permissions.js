#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

const pb = new PocketBase('http://127.0.0.1:8090');

async function fixPermissions() {
  try {
    console.log('🔐 Authenticating as admin...');

    // Authenticate as admin
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated successfully');

    console.log('\n🔓 Setting up collection permissions...');

    // Get collections
    const collections = await pb.collections.getFullList();
    const eventsCollection = collections.find(c => c.name === 'events');
    const registrationsCollection = collections.find(c => c.name === 'registrations');

    if (eventsCollection) {
      console.log('📅 Updating events collection permissions...');

      await pb.collections.update(eventsCollection.id, {
        listRule: '', // Allow anyone to list events
        viewRule: '', // Allow anyone to view events
        createRule: null, // Only authenticated users can create
        updateRule: null, // Only authenticated users can update
        deleteRule: null  // Only authenticated users can delete
      });

      console.log('✅ Events collection permissions updated');
    }

    if (registrationsCollection) {
      console.log('📝 Updating registrations collection permissions...');

      await pb.collections.update(registrationsCollection.id, {
        listRule: null, // Only authenticated users can list
        viewRule: null, // Only authenticated users can view
        createRule: '', // Allow anyone to create registrations
        updateRule: null, // Only authenticated users can update
        deleteRule: null  // Only authenticated users can delete
      });

      console.log('✅ Registrations collection permissions updated');
    }

    console.log('\n🎉 Permissions fixed successfully!');
    console.log('\n📋 Summary:');
    console.log('   • Events: Public read access (list & view)');
    console.log('   • Registrations: Public create access');
    console.log('\n🌐 Your EventHub app should now work properly!');
    console.log('   • Frontend: http://localhost:5175');
    console.log('   • Try refreshing the page to see events');

  } catch (error) {
    console.error('❌ Error fixing permissions:', error.message);
    if (error.response?.data) {
      console.error('Response data:', error.response.data);
    }
    process.exit(1);
  }
}

// Run fix
fixPermissions();