#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function debugEventDetails() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    const eventId = 'h6ps2ilv34u1iev'; // The specific event ID from the URL

    console.log('🔍 Debugging Event Details Page');
    console.log('==============================');
    console.log(`Event ID: ${eventId}`);

    // Test 1: Fetch the specific event
    console.log('\n1️⃣ Fetching event details...');
    try {
      const event = await pb.collection('events').getOne(eventId);
      console.log('✅ Event found:', event.title);
      console.log('Event data:', JSON.stringify(event, null, 2));
    } catch (error) {
      console.error('❌ Failed to fetch event:', error.message);
      return;
    }

    // Test 2: Fetch all registrations to see the data structure
    console.log('\n2️⃣ Examining all registrations...');
    const allRegistrations = await pb.collection('registrations').getFullList();
    console.log(`Found ${allRegistrations.length} total registrations`);

    if (allRegistrations.length > 0) {
      console.log('\n📋 Registration data structure:');
      allRegistrations.forEach((reg, index) => {
        console.log(`Registration ${index + 1}:`, JSON.stringify(reg, null, 2));
      });

      // Check for the field name issue
      const sampleReg = allRegistrations[0];
      console.log('\n🔍 Analyzing field names:');
      console.log('Available fields:', Object.keys(sampleReg));

      if ('event' in sampleReg) {
        console.log('✅ "event" field exists');
      } else if ('evant' in sampleReg) {
        console.log('❌ Field is misspelled as "evant"');
      } else {
        console.log('❌ No event relation field found');
      }
    }

    // Test 3: Try different filter approaches
    console.log('\n3️⃣ Testing registration filtering approaches...');

    // Approach 1: Direct filter
    try {
      console.log('Trying direct filter...');
      const directFilter = await pb.collection('registrations').getFullList({
        filter: `event = "${eventId}"`
      });
      console.log(`✅ Direct filter worked: ${directFilter.length} results`);
    } catch (error) {
      console.log('❌ Direct filter failed:', error.message);
    }

    // Approach 2: Alternative filter syntax
    try {
      console.log('Trying alternative filter syntax...');
      const altFilter = await pb.collection('registrations').getFullList({
        filter: `event="${eventId}"`
      });
      console.log(`✅ Alternative filter worked: ${altFilter.length} results`);
    } catch (error) {
      console.log('❌ Alternative filter failed:', error.message);
    }

    // Approach 3: Check if the field is actually "evant"
    if (allRegistrations.length > 0 && 'evant' in allRegistrations[0]) {
      try {
        console.log('Trying filter with "evant" field...');
        const evantFilter = await pb.collection('registrations').getFullList({
          filter: `evant = "${eventId}"`
        });
        console.log(`✅ "evant" filter worked: ${evantFilter.length} results`);
      } catch (error) {
        console.log('❌ "evant" filter failed:', error.message);
      }
    }

    // Test 4: Simulate what the EventDetails component does
    console.log('\n4️⃣ Simulating EventDetails component behavior...');

    // This is what the component tries to do
    try {
      // First get the event
      const event = await pb.collection('events').getOne(eventId);
      console.log(`✅ Got event: ${event.title}`);

      // Then get registrations for this event
      const registrations = await pb.collection('registrations').getFullList({
        filter: `event = "${eventId}"`,
        sort: 'registration_date',
      });
      console.log(`✅ Got ${registrations.length} registrations for this event`);

      if (registrations.length > 0) {
        console.log('\n✅ Event details page should show participants:');
        registrations.forEach((reg, index) => {
          console.log(`  ${index + 1}. ${reg.participant_name} (${reg.participant_email})`);
        });
      } else {
        console.log('⚠️  No registrations found for this event - this is why participants list is empty');
      }

    } catch (componentError) {
      console.error('❌ Component simulation failed:', componentError.message);
      console.log('\nThis is likely the source of the console errors on the event details page');

      // Suggest workaround
      console.log('\n💡 Workaround: Update the EventDetails component to handle this error gracefully');
    }

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
    if (error.response?.data) {
      console.error('Error details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

debugEventDetails();