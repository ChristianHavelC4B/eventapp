#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function recreateRegistrations() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    // Get collections
    const collections = await pb.collections.getFullList();
    const eventsCollection = collections.find(c => c.name === 'events');
    let registrationsCollection = collections.find(c => c.name === 'registrations');

    if (!eventsCollection) {
      throw new Error('Events collection not found!');
    }

    console.log(`✅ Found events collection: ${eventsCollection.id}`);

    // Delete existing registrations collection if it exists
    if (registrationsCollection) {
      console.log('\n🗑️ Deleting existing broken registrations collection...');
      await pb.collections.delete(registrationsCollection.id);
      console.log('✅ Deleted existing registrations collection');
    }

    // Create fresh registrations collection
    console.log('\n📝 Creating fresh registrations collection...');

    const newRegistrationsCollection = await pb.collections.create({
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
      listRule: '', // Allow public listing (so we can show participants)
      viewRule: '', // Allow public viewing
      createRule: '', // Allow public registration
      updateRule: null,
      deleteRule: null
    });

    console.log('✅ Fresh registrations collection created:', newRegistrationsCollection.id);

    // Verify the schema was created properly
    console.log('\n🔍 Verifying new collection schema...');
    const verifyCollection = await pb.collections.getOne(newRegistrationsCollection.id);

    if (verifyCollection.schema && verifyCollection.schema.length > 0) {
      console.log('✅ Schema fields confirmed:');
      verifyCollection.schema.forEach(field => {
        console.log(`  - ${field.name}: ${field.type} (required: ${field.required})`);
      });

      // Test creating a registration with proper field data
      console.log('\n🧪 Testing registration creation...');

      const events = await pb.collection('events').getFullList({ limit: 1 });
      if (events.length === 0) {
        throw new Error('No events available for testing');
      }

      const testRegistration = {
        event: events[0].id,
        participant_name: 'Fresh Test User',
        participant_email: 'freshtest@example.com',
        registration_date: new Date().toISOString()
      };

      const createdReg = await pb.collection('registrations').create(testRegistration);
      console.log('✅ Test registration created:', JSON.stringify(createdReg, null, 2));

      // Verify field data is preserved
      if (createdReg.participant_name) {
        console.log(`✅ SUCCESS! Registration has field data: ${createdReg.participant_name}`);

        // Test public access
        console.log('\n🌐 Testing public access...');
        const publicPb = new PocketBase('http://127.0.0.1:8090');

        try {
          const publicRegs = await publicPb.collection('registrations').getFullList();
          console.log(`✅ Public access works! Found ${publicRegs.length} registrations`);

          if (publicRegs.length > 0 && publicRegs[0].participant_name) {
            console.log('✅ Public registration has field data!');
            console.log('\n🎉 SUCCESS! Event details should now show participants!');
            console.log('🌐 Go to http://localhost:5175 → click any event → scroll down to see participants');
          }

          // Test filtering by event
          const eventRegs = await publicPb.collection('registrations').getFullList({
            filter: `event="${events[0].id}"`
          });
          console.log(`✅ Filter by event works! Found ${eventRegs.length} registrations for this event`);

        } catch (publicError) {
          console.error('❌ Public access failed:', publicError.message);
        }

        // Clean up test registration
        await pb.collection('registrations').delete(createdReg.id);
        console.log('✅ Test registration cleaned up');

      } else {
        console.log('❌ Registration still missing field data - SDK issue persists');
      }

    } else {
      console.log('❌ New collection still has empty schema - SDK issue persists');
    }

  } catch (error) {
    console.error('❌ Error recreating registrations:', error.message);
    if (error.response?.data) {
      console.error('Response details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

recreateRegistrations();