#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function fixSchema() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    console.log('\n🗑️ Deleting broken collections...');

    const collections = await pb.collections.getFullList();

    // Delete events and registrations collections
    const eventsCollection = collections.find(c => c.name === 'events');
    const registrationsCollection = collections.find(c => c.name === 'registrations');

    if (registrationsCollection) {
      await pb.collections.delete(registrationsCollection.id);
      console.log('✅ Deleted registrations collection');
    }

    if (eventsCollection) {
      await pb.collections.delete(eventsCollection.id);
      console.log('✅ Deleted events collection');
    }

    console.log('\n📅 Creating events collection with proper schema...');

    // Create events collection step by step
    const eventsCollectionData = {
      name: 'events',
      type: 'base',
      schema: [
        {
          name: 'title',
          type: 'text',
          required: true,
          options: {
            min: 3,
            max: 100
          }
        },
        {
          name: 'description',
          type: 'text',
          required: true,
          options: {
            min: 10,
            max: 2000
          }
        },
        {
          name: 'date',
          type: 'date',
          required: true,
          options: {}
        },
        {
          name: 'location',
          type: 'text',
          required: true,
          options: {
            min: 3,
            max: 200
          }
        },
        {
          name: 'category',
          type: 'select',
          required: false,
          options: {
            maxSelect: 1,
            values: ['conference', 'workshop', 'festival', 'meetup', 'other']
          }
        },
        {
          name: 'max_participants',
          type: 'number',
          required: false,
          options: {
            min: 1
          }
        }
      ],
      listRule: '',
      viewRule: '',
      createRule: null,
      updateRule: null,
      deleteRule: null
    };

    console.log('Creating with data:', JSON.stringify(eventsCollectionData, null, 2));

    const newEventsCollection = await pb.collections.create(eventsCollectionData);
    console.log('✅ Events collection created:', newEventsCollection.id);

    // Verify the schema was created correctly
    const verifyEvents = await pb.collections.getOne(newEventsCollection.id);
    console.log('📊 Events schema verification:');
    if (verifyEvents.schema && verifyEvents.schema.length > 0) {
      verifyEvents.schema.forEach(field => {
        console.log(`  ✓ ${field.name}: ${field.type} (required: ${field.required})`);
      });
    } else {
      console.log('  ❌ No schema fields found!');
      return;
    }

    console.log('\n📝 Creating registrations collection...');

    const registrationsCollectionData = {
      name: 'registrations',
      type: 'base',
      schema: [
        {
          name: 'event',
          type: 'relation',
          required: true,
          options: {
            collectionId: newEventsCollection.id,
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
      listRule: null,
      viewRule: null,
      createRule: '',
      updateRule: null,
      deleteRule: null
    };

    const newRegistrationsCollection = await pb.collections.create(registrationsCollectionData);
    console.log('✅ Registrations collection created:', newRegistrationsCollection.id);

    // Verify registrations schema
    const verifyRegistrations = await pb.collections.getOne(newRegistrationsCollection.id);
    console.log('📊 Registrations schema verification:');
    if (verifyRegistrations.schema && verifyRegistrations.schema.length > 0) {
      verifyRegistrations.schema.forEach(field => {
        console.log(`  ✓ ${field.name}: ${field.type} (required: ${field.required})`);
      });
    } else {
      console.log('  ❌ No schema fields found!');
      return;
    }

    console.log('\n🌱 Creating test event with new schema...');

    const testEvent = {
      title: 'React Workshop',
      description: 'Learn React fundamentals in this hands-on workshop',
      date: '2025-09-26',
      location: 'Tech Hub Downtown',
      category: 'workshop',
      max_participants: 25
    };

    console.log('Creating test event:', JSON.stringify(testEvent, null, 2));

    const createdEvent = await pb.collection('events').create(testEvent);
    console.log('✅ Test event created:', JSON.stringify(createdEvent, null, 2));

    // Verify we can retrieve it with all fields
    const retrievedEvent = await pb.collection('events').getOne(createdEvent.id);
    console.log('✅ Event retrieved with fields:', JSON.stringify(retrievedEvent, null, 2));

    console.log('\n🎉 Schema fix completed!');
    console.log('✅ Collections now have proper schemas with data fields!');

  } catch (error) {
    console.error('❌ Error fixing schema:', error.message);
    if (error.response?.data) {
      console.error('Response details:', JSON.stringify(error.response.data, null, 2));
    }
    console.error('Full error:', error);
  }
}

fixSchema();