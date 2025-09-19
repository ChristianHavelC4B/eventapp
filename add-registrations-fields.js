#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function addRegistrationsFields() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    // Get collections
    const collections = await pb.collections.getFullList();
    const eventsCollection = collections.find(c => c.name === 'events');
    const registrationsCollection = collections.find(c => c.name === 'registrations');

    if (!eventsCollection) {
      throw new Error('Events collection not found!');
    }

    if (!registrationsCollection) {
      throw new Error('Registrations collection not found!');
    }

    console.log(`✅ Found events collection: ${eventsCollection.id}`);
    console.log(`✅ Found registrations collection: ${registrationsCollection.id}`);

    console.log('\n📝 Adding fields to registrations collection...');

    // Update the registrations collection to add the missing schema fields
    const updatedCollection = await pb.collections.update(registrationsCollection.id, {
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
      listRule: '', // Empty string allows public listing
      viewRule: '', // Empty string allows public viewing
      createRule: '', // Empty string allows public creation
      updateRule: null,
      deleteRule: null
    });

    console.log('✅ Registrations collection schema updated!');

    // Verify the schema was applied
    console.log('\n🔍 Verifying updated schema...');
    const verifyCollection = await pb.collections.getOne(registrationsCollection.id);

    if (verifyCollection.schema && verifyCollection.schema.length > 0) {
      console.log('✅ Schema fields found:');
      verifyCollection.schema.forEach(field => {
        console.log(`  - ${field.name}: ${field.type} (required: ${field.required})`);
      });
    } else {
      console.log('❌ Schema still empty - programmatic update may have failed');
      throw new Error('Schema update failed');
    }

    // Test creating a registration with the new schema
    console.log('\n🧪 Testing registration creation with new schema...');

    const events = await pb.collection('events').getFullList({ limit: 1 });
    if (events.length === 0) {
      throw new Error('No events available for testing');
    }

    const testRegistration = {
      event: events[0].id,
      participant_name: 'Schema Test User',
      participant_email: 'schematest@example.com',
      registration_date: new Date().toISOString()
    };

    console.log('Creating test registration...');
    const createdReg = await pb.collection('registrations').create(testRegistration);
    console.log('✅ Registration created with field data:', JSON.stringify(createdReg, null, 2));

    // Fetch it back to verify field data is preserved
    const fetchedReg = await pb.collection('registrations').getOne(createdReg.id);
    console.log('✅ Fetched registration with fields:', JSON.stringify(fetchedReg, null, 2));

    if (fetchedReg.participant_name) {
      console.log(`✅ SUCCESS! Registration has field data: ${fetchedReg.participant_name}`);
    } else {
      console.log('❌ Registration still missing field data');
    }

    // Clean up test registration
    await pb.collection('registrations').delete(createdReg.id);
    console.log('✅ Test registration cleaned up');

    console.log('\n🎉 Registrations collection is now properly configured!');
    console.log('🌐 Event details should now show participants at http://localhost:5175');

  } catch (error) {
    console.error('❌ Error updating registrations schema:', error.message);
    if (error.response?.data) {
      console.error('Response details:', JSON.stringify(error.response.data, null, 2));
    }

    console.log('\n💡 If programmatic update failed, please add fields manually:');
    console.log('1. Go to http://127.0.0.1:8090/_/');
    console.log('2. Collections → registrations → Fields tab');
    console.log('3. Add these fields:');
    console.log('   - event (Relation to events, required, cascade delete)');
    console.log('   - participant_name (Text, required, min:2, max:100)');
    console.log('   - participant_email (Email, required)');
    console.log('   - registration_date (Date, optional)');
    console.log('4. API rules → Set List and View rules to empty strings');
  }
}

addRegistrationsFields();