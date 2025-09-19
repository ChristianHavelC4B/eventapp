#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function testRegistrationCount() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');
    const eventId = 'h6ps2ilv34u1iev';

    console.log('🧪 Testing Registration Count Updates');
    console.log('====================================');

    // Step 1: Create a test registration
    console.log('\n1️⃣ Creating test registration...');
    const testReg = {
      event: eventId,
      participant_name: 'Count Test User',
      participant_email: 'counttest@example.com',
      registration_date: new Date().toISOString()
    };

    const createdReg = await pb.collection('registrations').create(testReg);
    console.log('✅ Registration created:', createdReg.id);
    console.log('Registration data:', JSON.stringify(createdReg, null, 2));

    // Step 2: Check what the eventsService.getById returns (this is what EventDetails uses)
    console.log('\n2️⃣ Testing eventsService.getById (what EventDetails page uses)...');

    // Simulate the eventsService.getById function
    try {
      const event = await pb.collection('events').getOne(eventId);
      console.log('✅ Got event:', event.title);

      // Get registration count manually (this is what eventsService.getById should do)
      console.log('\n3️⃣ Counting registrations for this event...');

      // Try different approaches to count registrations
      console.log('Approach 1: Get all and filter client-side...');
      const allRegistrations = await pb.collection('registrations').getFullList();
      console.log(`Total registrations in database: ${allRegistrations.length}`);

      // Filter for this specific event
      const eventRegistrations = allRegistrations.filter(reg =>
        reg.event === eventId || reg.evant === eventId
      );
      console.log(`Registrations for this event: ${eventRegistrations.length}`);

      if (eventRegistrations.length > 0) {
        console.log('Event registrations found:');
        eventRegistrations.forEach((reg, index) => {
          console.log(`  ${index + 1}. ${reg.participant_name} (event field: ${reg.event || reg.evant || 'undefined'})`);
        });
      }

      // Test the actual eventsService function
      console.log('\n4️⃣ Testing actual eventsService.getById...');

      // We need to simulate this since we can't import it directly
      const eventWithRegistrations = {
        ...event,
        registrations_count: eventRegistrations.length
      };

      console.log('Event with registration count:', {
        title: eventWithRegistrations.title,
        registrations_count: eventWithRegistrations.registrations_count,
        max_participants: eventWithRegistrations.max_participants
      });

      if (eventWithRegistrations.registrations_count > 0) {
        console.log('✅ Registration count should show up in EventDetails page');
      } else {
        console.log('❌ Registration count is 0 - this is why count doesn\'t update');
      }

    } catch (error) {
      console.error('❌ eventsService simulation failed:', error.message);
    }

    // Step 3: Test what happens when we try to fetch registrations for EventDetails
    console.log('\n5️⃣ Testing registrations fetch for EventDetails...');

    try {
      // This simulates what EventDetails component does
      const allRegs = await pb.collection('registrations').getFullList();
      const filteredRegs = allRegs.filter(reg =>
        reg.event === eventId || reg.evant === eventId
      );

      console.log(`EventDetails would show ${filteredRegs.length} participants`);

      if (filteredRegs.length > 0) {
        console.log('Participants to display:');
        filteredRegs.forEach((reg, index) => {
          console.log(`  ${index + 1}. ${reg.participant_name} (${reg.participant_email})`);
        });
      }

    } catch (error) {
      console.error('❌ EventDetails simulation failed:', error.message);
    }

    // Clean up
    await pb.collection('registrations').delete(createdReg.id);
    console.log('\n✅ Test registration cleaned up');

    console.log('\n📋 DIAGNOSIS:');
    console.log('- If registration count shows 0: The event field linkage is broken');
    console.log('- If EventDetails shows 0 participants: Same issue');
    console.log('- Root cause: The "event" relation field is not properly linking to events');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response?.data) {
      console.error('Error details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

testRegistrationCount();