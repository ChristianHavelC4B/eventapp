#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function simulatePageLoad() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');
    const eventId = 'nogb0t8z50cnf6l'; // The specific event with console errors

    console.log('🔄 Simulating Page Load for EventDetails');
    console.log('========================================');
    console.log(`Simulating: http://localhost:5175/events/${eventId}`);

    // Step 1: Simulate what happens when EventDetails component mounts
    console.log('\n1️⃣ Component Mount - useEffect triggers...');

    try {
      console.log('   📡 Calling eventsService.getById...');

      // This is what eventsService.getById does
      console.log('      - Fetching event...');
      const event = await pb.collection('events').getOne(eventId);
      console.log('      ✅ Event fetched successfully');

      console.log('      - Fetching registration count...');
      let registrations_count = 0;

      try {
        // First attempt: server-side filtering
        const registrations = await pb.collection('registrations').getFullList({
          filter: `event = "${eventId}"`,
        });
        registrations_count = registrations.length;
        console.log(`      ✅ Server-side count: ${registrations_count}`);
      } catch (regError) {
        console.log(`      ⚠️  Server-side failed: ${regError.message}`);

        // Fallback attempt
        try {
          const allRegistrations = await pb.collection('registrations').getFullList();
          const eventRegistrations = allRegistrations.filter(reg => reg.event === eventId);
          registrations_count = eventRegistrations.length;
          console.log(`      ✅ Fallback count: ${registrations_count}`);
        } catch (fallbackError) {
          console.log(`      ❌ Fallback failed: ${fallbackError.message}`);
        }
      }

      const eventWithRegistrations = { ...event, registrations_count };
      console.log('   ✅ eventsService.getById completed successfully');

      console.log('\n   📡 Calling registrationsService.getByEvent...');

      try {
        // Server-side filtering attempt
        const eventRegistrations = await pb.collection('registrations').getFullList({
          filter: `event = "${eventId}"`,
          sort: 'registration_date',
        });
        console.log(`      ✅ Server-side filtering: ${eventRegistrations.length} registrations`);

        if (eventRegistrations.length > 0) {
          console.log('      📋 Registration data:');
          eventRegistrations.forEach((reg, index) => {
            console.log(`         ${index + 1}. ${reg.participant_name} (${reg.participant_email})`);
          });
        }

      } catch (filterError) {
        console.log(`      ⚠️  Server-side filtering failed: ${filterError.message}`);

        // Fallback to client-side
        try {
          const allRegs = await pb.collection('registrations').getFullList();
          const filteredRegs = allRegs.filter(reg => reg.event === eventId || reg.evant === eventId);
          console.log(`      ✅ Client-side filtering: ${filteredRegs.length} registrations`);
        } catch (fallbackError) {
          console.log(`      ❌ Client-side fallback failed: ${fallbackError.message}`);
        }
      }

      console.log('\n✅ Component mount simulation completed successfully');

    } catch (componentError) {
      console.error('❌ Component mount failed:', componentError.message);
      console.error('   This would cause the EventDetails page to show an error state');

      if (componentError.response?.data) {
        console.error('   Error details:', JSON.stringify(componentError.response.data, null, 2));
      }
    }

    // Step 2: Test potential edge cases that might cause console errors
    console.log('\n2️⃣ Testing Edge Cases...');

    // Edge case 1: Invalid date handling
    console.log('   Testing date formatting...');
    try {
      const event = await pb.collection('events').getOne(eventId);
      const date = new Date(event.date);
      const formattedDate = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      console.log(`   ✅ Date formatting works: ${formattedDate}`);
    } catch (dateError) {
      console.log(`   ❌ Date formatting failed: ${dateError.message}`);
    }

    // Edge case 2: HTML content rendering
    console.log('   Testing HTML content...');
    try {
      const event = await pb.collection('events').getOne(eventId);
      if (event.description && event.description.includes('<')) {
        console.log('   ✅ HTML description detected (uses dangerouslySetInnerHTML)');
      } else {
        console.log('   ℹ️  Plain text description');
      }
    } catch (htmlError) {
      console.log(`   ❌ HTML content test failed: ${htmlError.message}`);
    }

    // Edge case 3: Category color mapping
    console.log('   Testing category color mapping...');
    try {
      const event = await pb.collection('events').getOne(eventId);
      const categoryColors = {
        'conference': 'bg-blue-100 text-blue-800',
        'workshop': 'bg-green-100 text-green-800',
        'festival': 'bg-purple-100 text-purple-800',
        'meetup': 'bg-orange-100 text-orange-800',
      };
      const color = categoryColors[event.category] || 'bg-gray-100 text-gray-800';
      console.log(`   ✅ Category color mapping: ${event.category} → ${color}`);
    } catch (colorError) {
      console.log(`   ❌ Category color mapping failed: ${colorError.message}`);
    }

    console.log('\n🎯 Simulation Complete');
    console.log('If no errors appeared above, the console errors might be:');
    console.log('1. React DevTools warnings');
    console.log('2. Browser extension conflicts');
    console.log('3. Hot reload issues');
    console.log('4. Network timing issues');

  } catch (error) {
    console.error('❌ Simulation failed:', error.message);
    console.error('This indicates a fundamental issue with the API or data');
  }
}

simulatePageLoad();