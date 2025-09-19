#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function debugRegistrations() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🧪 Testing registrations without authentication...');

    // Test 1: Get all registrations
    console.log('\n1️⃣ Testing: Get all registrations');
    try {
      const allRegistrations = await pb.collection('registrations').getFullList();
      console.log(`✅ Found ${allRegistrations.length} registrations`);

      if (allRegistrations.length > 0) {
        console.log('Sample registration:', JSON.stringify(allRegistrations[0], null, 2));

        // Check if the registration has field data
        const reg = allRegistrations[0];
        if (reg.participant_name) {
          console.log(`✅ Registration has field data: ${reg.participant_name}`);
        } else {
          console.log('❌ Registration missing field data (schema issue)');
        }
      }
    } catch (error) {
      console.error('❌ Failed to get registrations:', error.message);
    }

    // Test 2: Get all events to find one with registrations
    console.log('\n2️⃣ Testing: Get events for filtering');
    try {
      const events = await pb.collection('events').getFullList();
      console.log(`✅ Found ${events.length} events`);

      if (events.length > 0) {
        const firstEvent = events[0];
        console.log(`Testing with event: ${firstEvent.title} (ID: ${firstEvent.id})`);

        // Test 3: Try filtering registrations by event
        console.log('\n3️⃣ Testing: Filter registrations by event');
        try {
          // Test simpler filter syntax
          const eventRegistrations = await pb.collection('registrations').getFullList({
            filter: `event="${firstEvent.id}"`
          });
          console.log(`✅ Found ${eventRegistrations.length} registrations for this event`);

          if (eventRegistrations.length > 0) {
            console.log('Event registration:', JSON.stringify(eventRegistrations[0], null, 2));
          }

        } catch (filterError) {
          console.error('❌ Filter failed:', filterError.message);

          // Try alternative filter syntax
          console.log('🔄 Trying alternative filter syntax...');
          try {
            const altRegistrations = await pb.collection('registrations').getFullList({
              filter: `event='${firstEvent.id}'`
            });
            console.log(`✅ Alternative filter worked! Found ${altRegistrations.length} registrations`);
          } catch (altError) {
            console.error('❌ Alternative filter also failed:', altError.message);
          }
        }
      }

    } catch (error) {
      console.error('❌ Failed to get events:', error.message);
    }

    // Test 4: Try to create a test registration
    console.log('\n4️⃣ Testing: Create test registration');

    // First authenticate as admin
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated for test registration');

    const events = await pb.collection('events').getFullList({ limit: 1 });
    if (events.length > 0) {
      const testReg = {
        event: events[0].id,
        participant_name: 'Debug Test User',
        participant_email: 'debug@test.com',
        registration_date: new Date().toISOString()
      };

      try {
        const createdReg = await pb.collection('registrations').create(testReg);
        console.log('✅ Test registration created:', JSON.stringify(createdReg, null, 2));

        // Try to fetch it back
        const fetchedReg = await pb.collection('registrations').getOne(createdReg.id);
        console.log('✅ Fetched back:', JSON.stringify(fetchedReg, null, 2));

        // Clean up
        await pb.collection('registrations').delete(createdReg.id);
        console.log('✅ Test registration cleaned up');

      } catch (createError) {
        console.error('❌ Failed to create test registration:', createError.message);
        if (createError.response?.data) {
          console.error('Error details:', JSON.stringify(createError.response.data, null, 2));
        }
      }
    }

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
    if (error.response?.data) {
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

debugRegistrations();