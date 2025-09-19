#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function addFieldsOnly() {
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

    console.log('\n🔍 Current registrations collection state:');
    console.log('Current schema:', registrationsCollection.schema ? registrationsCollection.schema.length : 'undefined');
    console.log('List rule:', registrationsCollection.listRule);
    console.log('View rule:', registrationsCollection.viewRule);
    console.log('Create rule:', registrationsCollection.createRule);

    // Try to update ONLY the schema fields (keeping everything else the same)
    console.log('\n📝 Adding fields to existing registrations collection...');

    const newSchema = [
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
    ];

    console.log('Attempting to update schema with', newSchema.length, 'fields...');

    // Update only the schema, preserve existing rules
    const updateData = {
      schema: newSchema
      // Don't touch the rules - you've already set them correctly
    };

    const updatedCollection = await pb.collections.update(registrationsCollection.id, updateData);

    console.log('✅ Schema update completed');

    // Verify the schema was applied
    console.log('\n🔍 Verifying updated schema...');
    const verifyCollection = await pb.collections.getOne(registrationsCollection.id);

    if (verifyCollection.schema && verifyCollection.schema.length > 0) {
      console.log('✅ Schema fields found:');
      verifyCollection.schema.forEach(field => {
        console.log(`  - ${field.name}: ${field.type} (required: ${field.required})`);
      });

      // Test creating a registration with field data
      console.log('\n🧪 Testing registration creation with field data...');

      const events = await pb.collection('events').getFullList({ limit: 1 });
      if (events.length === 0) {
        throw new Error('No events available for testing');
      }

      const testRegistration = {
        event: events[0].id,
        participant_name: 'Test User With Fields',
        participant_email: 'testfields@example.com',
        registration_date: new Date().toISOString()
      };

      console.log('Creating test registration:', testRegistration);

      const createdReg = await pb.collection('registrations').create(testRegistration);
      console.log('✅ Test registration created:', JSON.stringify(createdReg, null, 2));

      // Verify field data is preserved
      if (createdReg.participant_name) {
        console.log(`✅ SUCCESS! Registration has field data: ${createdReg.participant_name}`);

        // Test public access now that you've fixed permissions
        console.log('\n🌐 Testing public access with new permissions...');
        const publicPb = new PocketBase('http://127.0.0.1:8090');

        try {
          const publicRegs = await publicPb.collection('registrations').getFullList();
          console.log(`✅ Public access works! Found ${publicRegs.length} registrations`);

          if (publicRegs.length > 0) {
            const sampleReg = publicRegs[publicRegs.length - 1]; // Get the newest one
            console.log('Sample public registration:', JSON.stringify(sampleReg, null, 2));

            if (sampleReg.participant_name) {
              console.log('✅ Public registrations have field data!');

              // Test filtering by event
              try {
                const eventRegs = await publicPb.collection('registrations').getFullList({
                  filter: `event="${events[0].id}"`
                });
                console.log(`✅ Event filtering works! Found ${eventRegs.length} registrations for this event`);

                console.log('\n🎉 COMPLETE SUCCESS!');
                console.log('✅ Schema has proper fields');
                console.log('✅ API permissions allow public access');
                console.log('✅ Registration creation works');
                console.log('✅ Event filtering works');
                console.log('\n🌐 Event details should now show participants at http://localhost:5175');

              } catch (filterError) {
                console.log('⚠️  Event filtering failed:', filterError.message);
                console.log('But basic functionality should still work');
              }

            } else {
              console.log('⚠️  Public registrations still missing field data');
            }
          }

        } catch (publicError) {
          console.error('❌ Public access failed:', publicError.message);
        }

        // Clean up test registration
        await pb.collection('registrations').delete(createdReg.id);
        console.log('✅ Test registration cleaned up');

      } else {
        console.log('❌ Registration still missing field data');
      }

    } else {
      console.log('❌ Schema still empty after update');
      console.log('The SDK compatibility issue persists');
    }

  } catch (error) {
    console.error('❌ Error adding fields:', error.message);
    if (error.response?.data) {
      console.error('Response details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

addFieldsOnly();