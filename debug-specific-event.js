#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function debugSpecificEvent() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');
    const eventId = 'nogb0t8z50cnf6l'; // The specific event with console errors

    console.log('🔍 Debugging Specific Event Console Errors');
    console.log('==========================================');
    console.log(`Event ID: ${eventId}`);

    // Test 1: Check if this event exists
    console.log('\n1️⃣ Checking if event exists...');
    try {
      const event = await pb.collection('events').getOne(eventId);
      console.log('✅ Event found:', event.title);
      console.log('Event data:', JSON.stringify(event, null, 2));
    } catch (error) {
      console.error('❌ Event not found:', error.message);
      console.log('This could be causing 404 errors in the frontend');
      return;
    }

    // Test 2: Simulate exactly what EventDetails component does
    console.log('\n2️⃣ Simulating EventDetails component workflow...');

    try {
      // Step 2a: Get the event (what useEffect does first)
      console.log('Step 2a: Getting event via eventsService.getById...');

      const event = await pb.collection('events').getOne(eventId);
      console.log('✅ Event retrieved successfully');

      // Step 2b: Get registration count (what eventsService.getById does)
      console.log('Step 2b: Getting registration count...');

      try {
        const registrations = await pb.collection('registrations').getFullList({
          filter: `event = "${eventId}"`,
        });
        const registrations_count = registrations.length;
        console.log(`✅ Registration count: ${registrations_count}`);

        const eventWithRegistrations = {
          ...event,
          registrations_count
        };

        console.log('Event with registration data:', {
          title: eventWithRegistrations.title,
          registrations_count: eventWithRegistrations.registrations_count,
          max_participants: eventWithRegistrations.max_participants
        });

      } catch (regCountError) {
        console.log('⚠️  Registration count failed, trying fallback...');

        // Fallback method
        const allRegistrations = await pb.collection('registrations').getFullList();
        const eventRegistrations = allRegistrations.filter(reg => reg.event === eventId);
        console.log(`✅ Fallback registration count: ${eventRegistrations.length}`);
      }

      // Step 2c: Get registrations for participant list (what EventDetails useEffect does)
      console.log('Step 2c: Getting registrations for participant list...');

      try {
        // Try server-side filtering first
        const eventRegistrations = await pb.collection('registrations').getFullList({
          filter: `event = "${eventId}"`,
          sort: 'registration_date',
        });
        console.log(`✅ Server-side filtering worked: ${eventRegistrations.length} registrations`);

        if (eventRegistrations.length > 0) {
          console.log('Participants:');
          eventRegistrations.forEach((reg, index) => {
            console.log(`  ${index + 1}. ${reg.participant_name} (${reg.participant_email})`);
          });
        }

      } catch (filterError) {
        console.log('⚠️  Server-side filtering failed, trying client-side...');

        // Client-side fallback
        const allRegistrations = await pb.collection('registrations').getFullList();
        const eventRegistrations = allRegistrations.filter(reg => reg.event === eventId);
        console.log(`✅ Client-side filtering worked: ${eventRegistrations.length} registrations`);
      }

    } catch (componentError) {
      console.error('❌ EventDetails simulation failed:', componentError.message);
      console.error('Error details:', JSON.stringify(componentError.response?.data || {}, null, 2));

      console.log('\n🔍 This is likely causing the console errors you see');

      // Check specific error types that might cause frontend issues
      if (componentError.status === 404) {
        console.log('❌ 404 Error: Event not found - frontend will show error state');
      } else if (componentError.status === 403) {
        console.log('❌ 403 Error: Permission denied - check API rules');
      } else if (componentError.message?.includes('autocancelled')) {
        console.log('⚠️  Request cancelled - network or timing issue');
      } else {
        console.log('❌ Unexpected error type:', componentError.message);
      }
    }

    // Test 3: Check all events to see if there are data issues
    console.log('\n3️⃣ Checking all events for potential issues...');
    const allEvents = await pb.collection('events').getFullList();
    console.log(`Total events: ${allEvents.length}`);

    allEvents.forEach((event, index) => {
      const hasIssues = [];
      if (!event.title) hasIssues.push('no title');
      if (!event.description) hasIssues.push('no description');
      if (!event.date) hasIssues.push('no date');
      if (!event.location) hasIssues.push('no location');

      const status = hasIssues.length > 0 ? `⚠️  Issues: ${hasIssues.join(', ')}` : '✅ OK';
      console.log(`  ${index + 1}. ${event.id} - ${event.title || 'NO TITLE'} - ${status}`);
    });

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
    if (error.response?.data) {
      console.error('Error details:', JSON.stringify(error.response.data, null, 2));
    }

    console.log('\n💡 Potential solutions:');
    console.log('1. Check if the event ID exists in the database');
    console.log('2. Verify API permissions are correct');
    console.log('3. Check for network connectivity issues');
    console.log('4. Look for data corruption in the events collection');
  }
}

debugSpecificEvent();