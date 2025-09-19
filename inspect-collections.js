#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function inspectCollections() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    console.log('\n📊 Inspecting collections...');
    const collections = await pb.collections.getFullList();

    console.log(`Found ${collections.length} collections:`);
    collections.forEach(collection => {
      console.log(`\n📁 Collection: ${collection.name} (ID: ${collection.id})`);
      console.log(`   Type: ${collection.type}`);
      console.log(`   Created: ${collection.created}`);
      console.log(`   Updated: ${collection.updated}`);

      console.log('   Schema:');
      if (collection.schema && collection.schema.length > 0) {
        collection.schema.forEach(field => {
          console.log(`     - ${field.name}: ${field.type} (required: ${field.required})`);
          if (field.options) {
            console.log(`       Options:`, JSON.stringify(field.options));
          }
        });
      } else {
        console.log('     (no schema fields)');
      }

      console.log('   Rules:');
      console.log(`     List: ${collection.listRule || '(none)'}`);
      console.log(`     View: ${collection.viewRule || '(none)'}`);
      console.log(`     Create: ${collection.createRule || '(none)'}`);
      console.log(`     Update: ${collection.updateRule || '(none)'}`);
      console.log(`     Delete: ${collection.deleteRule || '(none)'}`);
    });

    // Let's also check what PocketBase thinks about our event record structure
    console.log('\n🔍 Checking raw record data...');
    const rawRecords = await fetch('http://127.0.0.1:8090/api/collections/events/records', {
      headers: {
        'Authorization': `Bearer ${pb.authStore.token}`
      }
    }).then(res => res.json());

    console.log('Raw API response:', JSON.stringify(rawRecords, null, 2));

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response?.data) {
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

inspectCollections();