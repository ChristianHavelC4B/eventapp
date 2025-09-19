#!/usr/bin/env node

const fetch = require('node-fetch').default || require('node-fetch');

async function setupWithRawHTTP() {
  try {
    console.log('🔐 Getting auth token...');

    // First authenticate to get admin token
    const authResponse = await fetch('http://127.0.0.1:8090/api/admins/auth-with-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        identity: 'admin@eventapp.com',
        password: 'admin123456'
      })
    });

    const authData = await authResponse.json();
    if (!authData.token) {
      throw new Error('Authentication failed: ' + JSON.stringify(authData));
    }

    const token = authData.token;
    console.log('✅ Admin authenticated');

    // Delete existing collections
    console.log('\n🗑️ Deleting existing collections...');

    const collectionsResponse = await fetch('http://127.0.0.1:8090/api/collections', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const collectionsData = await collectionsResponse.json();
    const existingCollections = collectionsData.items || [];

    for (const collection of existingCollections) {
      if (collection.name === 'events' || collection.name === 'registrations') {
        await fetch(`http://127.0.0.1:8090/api/collections/${collection.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        console.log(`✅ Deleted ${collection.name} collection`);
      }
    }

    // Create events collection with raw HTTP
    console.log('\n📅 Creating events collection via raw HTTP...');

    const eventsSchema = [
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
    ];

    const eventsCollectionData = {
      name: 'events',
      type: 'base',
      schema: eventsSchema,
      listRule: '',
      viewRule: '',
      createRule: null,
      updateRule: null,
      deleteRule: null
    };

    console.log('Creating events collection with data:', JSON.stringify(eventsCollectionData, null, 2));

    const createEventsResponse = await fetch('http://127.0.0.1:8090/api/collections', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(eventsCollectionData)
    });

    const createdEventsCollection = await createEventsResponse.json();
    if (createEventsResponse.ok) {
      console.log('✅ Events collection created:', createdEventsCollection.id);
    } else {
      console.error('❌ Failed to create events collection:', createdEventsCollection);
      return;
    }

    // Verify events collection
    const verifyEventsResponse = await fetch(`http://127.0.0.1:8090/api/collections/${createdEventsCollection.id}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const verifyEventsData = await verifyEventsResponse.json();
    console.log('📊 Events collection schema verification:');
    if (verifyEventsData.schema && verifyEventsData.schema.length > 0) {
      verifyEventsData.schema.forEach(field => {
        console.log(`  ✓ ${field.name}: ${field.type} (required: ${field.required})`);
      });
    } else {
      console.log('  ❌ No schema fields found!');
      return;
    }

    // Create a test event
    console.log('\n🌱 Creating test event...');

    const testEventData = {
      title: 'React & TypeScript Workshop',
      description: 'Join us for an intensive hands-on workshop where you will learn to build modern web applications using React with TypeScript.',
      date: '2025-09-26',
      location: 'Tech Hub Downtown, 123 Innovation St',
      category: 'workshop',
      max_participants: 25
    };

    console.log('Creating event:', JSON.stringify(testEventData, null, 2));

    const createEventResponse = await fetch('http://127.0.0.1:8090/api/collections/events/records', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testEventData)
    });

    const createdEvent = await createEventResponse.json();
    if (createEventResponse.ok) {
      console.log('✅ Test event created:', JSON.stringify(createdEvent, null, 2));
    } else {
      console.error('❌ Failed to create test event:', createdEvent);
      return;
    }

    // Test public access
    console.log('\n🌐 Testing public API access...');

    const publicResponse = await fetch('http://127.0.0.1:8090/api/collections/events/records');
    const publicData = await publicResponse.json();

    if (publicResponse.ok) {
      console.log('✅ Public API works! Found events:', JSON.stringify(publicData, null, 2));
    } else {
      console.error('❌ Public API failed:', publicData);
    }

    console.log('\n🎉 Raw HTTP setup completed successfully!');
    console.log('🌐 Try refreshing http://localhost:5175 now!');

  } catch (error) {
    console.error('❌ Raw HTTP setup failed:', error.message);
    console.error('Full error:', error);
  }
}

setupWithRawHTTP();