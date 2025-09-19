#!/usr/bin/env node

const fetch = require('node-fetch').default || require('node-fetch');

async function updateSchemaWithHTTP() {
  try {
    console.log('🔐 Authenticating via HTTP...');

    // Authenticate to get admin token
    const authResponse = await fetch('http://127.0.0.1:8090/api/admins/auth-via-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'admin@eventapp.com',
        password: 'admin123456'
      })
    });

    let authData;
    if (authResponse.ok) {
      authData = await authResponse.json();
    } else {
      // Try alternative endpoint
      const altAuthResponse = await fetch('http://127.0.0.1:8090/api/admins/auth-with-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          identity: 'admin@eventapp.com',
          password: 'admin123456'
        })
      });

      if (altAuthResponse.ok) {
        authData = await altAuthResponse.json();
      } else {
        throw new Error('Authentication failed with both endpoints');
      }
    }

    const token = authData.token;
    console.log('✅ Admin authenticated via HTTP');

    // Get collections
    console.log('\n📋 Fetching collections...');
    const collectionsResponse = await fetch('http://127.0.0.1:8090/api/collections', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const collectionsData = await collectionsResponse.json();
    const collections = collectionsData.items || [];

    const eventsCollection = collections.find(c => c.name === 'events');
    const registrationsCollection = collections.find(c => c.name === 'registrations');

    if (!eventsCollection) {
      throw new Error('Events collection not found');
    }
    if (!registrationsCollection) {
      throw new Error('Registrations collection not found');
    }

    console.log(`✅ Found events collection: ${eventsCollection.id}`);
    console.log(`✅ Found registrations collection: ${registrationsCollection.id}`);

    // Update registrations collection schema
    console.log('\n🔧 Updating registrations schema via HTTP...');

    const updatedSchema = [
      {
        id: 'event_field',
        name: 'event',
        type: 'relation',
        system: false,
        required: true,
        options: {
          collectionId: eventsCollection.id,
          cascadeDelete: true,
          minSelect: null,
          maxSelect: 1,
          displayFields: ['title']
        }
      },
      {
        id: 'participant_name_field',
        name: 'participant_name',
        type: 'text',
        system: false,
        required: true,
        options: {
          min: 2,
          max: 100,
          pattern: ""
        }
      },
      {
        id: 'participant_email_field',
        name: 'participant_email',
        type: 'email',
        system: false,
        required: true,
        options: {
          exceptDomains: [],
          onlyDomains: []
        }
      },
      {
        id: 'registration_date_field',
        name: 'registration_date',
        type: 'date',
        system: false,
        required: false,
        options: {
          min: "",
          max: ""
        }
      }
    ];

    const updatePayload = {
      ...registrationsCollection,
      schema: updatedSchema,
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: null,
      deleteRule: null
    };

    console.log('Sending update payload...');

    const updateResponse = await fetch(`http://127.0.0.1:8090/api/collections/${registrationsCollection.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updatePayload)
    });

    const updateResult = await updateResponse.json();

    if (updateResponse.ok) {
      console.log('✅ Schema updated successfully via HTTP!');
      console.log('Updated collection:', JSON.stringify(updateResult, null, 2));

      // Verify the schema
      console.log('\n🔍 Verifying updated schema...');
      if (updateResult.schema && updateResult.schema.length > 0) {
        console.log('✅ Schema fields confirmed:');
        updateResult.schema.forEach(field => {
          console.log(`  - ${field.name}: ${field.type} (required: ${field.required})`);
        });

        // Test creating a registration
        console.log('\n🧪 Testing registration creation...');

        const testRegistration = {
          event: eventsCollection.id,
          participant_name: 'HTTP Test User',
          participant_email: 'httptest@example.com',
          registration_date: new Date().toISOString().split('T')[0]
        };

        const createResponse = await fetch('http://127.0.0.1:8090/api/collections/registrations/records', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(testRegistration)
        });

        const createdReg = await createResponse.json();

        if (createResponse.ok) {
          console.log('✅ Test registration created:', JSON.stringify(createdReg, null, 2));

          // Test public access
          console.log('\n🌐 Testing public access to registrations...');
          const publicResponse = await fetch('http://127.0.0.1:8090/api/collections/registrations/records');
          const publicData = await publicResponse.json();

          if (publicResponse.ok) {
            console.log('✅ Public access works!');
            console.log(`Found ${publicData.totalItems} registrations`);

            if (publicData.items.length > 0 && publicData.items[0].participant_name) {
              console.log('✅ Registration has field data!');
              console.log('\n🎉 SUCCESS! Event details should now show participants!');
              console.log('🌐 Go to http://localhost:5175 → click event → see participants');
            }
          }

          // Clean up test registration
          await fetch(`http://127.0.0.1:8090/api/collections/registrations/records/${createdReg.id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          console.log('✅ Test registration cleaned up');

        } else {
          console.error('❌ Test registration failed:', createdReg);
        }

      } else {
        console.log('❌ Schema still empty after update');
      }

    } else {
      console.error('❌ Schema update failed:', updateResult);
      throw new Error('HTTP schema update failed');
    }

  } catch (error) {
    console.error('❌ HTTP update failed:', error.message);
    console.log('\n💡 You still need to add the fields manually in the admin interface.');
  }
}

updateSchemaWithHTTP();