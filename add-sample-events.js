#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

async function addSampleEvents() {
  try {
    const pb = new PocketBase('http://127.0.0.1:8090');

    console.log('🔐 Authenticating as admin...');
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated');

    console.log('\n🌱 Adding sample events...');

    const sampleEvents = [
      {
        title: 'React & TypeScript Workshop',
        description: 'Join us for an intensive hands-on workshop where you will learn to build modern web applications using React with TypeScript. We will cover component architecture, state management, and best practices for type-safe development. Perfect for developers looking to level up their frontend skills!',
        date: '2025-09-26',
        location: 'Tech Hub Downtown, 123 Innovation St, Suite 500',
        category: 'workshop',
        max_participants: 25
      },
      {
        title: 'Annual Tech Conference 2024',
        description: 'The biggest technology conference of the year is back! Join industry leaders, innovative startups, and fellow developers for two days of inspiring talks, networking opportunities, and hands-on workshops. Featured speakers include leading experts from major tech companies and successful startup founders. Topics covered: AI/ML, Web Development, Mobile Apps, DevOps, and Emerging Technologies.',
        date: '2025-10-19',
        location: 'Convention Center, 456 Conference Ave',
        category: 'conference',
        max_participants: 500
      },
      {
        title: 'Local Developers Meetup',
        description: 'Monthly meetup for local developers to connect, share experiences, and learn from each other. This month we are focusing on modern web development trends and career growth strategies. Bring your questions, ideas, and enthusiasm!',
        date: '2025-10-03',
        location: 'Coffee & Code Cafe, 789 Developer Lane',
        category: 'meetup',
        max_participants: 30
      },
      {
        title: 'Summer Music Festival',
        description: 'Get ready for an unforgettable musical experience! Our Summer Music Festival features amazing local and international artists across multiple genres. Food trucks, art installations, and activities for all ages. Do not miss this celebration of music and community!',
        date: '2025-11-18',
        location: 'Riverside Park, 321 Festival Grounds',
        category: 'festival',
        max_participants: 1000
      },
      {
        title: 'Web Design Masterclass',
        description: 'Learn modern web design principles from industry professionals. This masterclass covers user experience design, visual hierarchy, color theory, and responsive design techniques. Bring your laptop and get ready to create stunning web designs!',
        date: '2025-10-10',
        location: 'Design Studio, 555 Creative Blvd',
        category: 'workshop',
        max_participants: 20
      }
    ];

    let createdCount = 0;

    for (const eventData of sampleEvents) {
      try {
        console.log(`Creating: ${eventData.title}...`);
        const event = await pb.collection('events').create(eventData);
        console.log(`✅ Created: ${event.title} (ID: ${event.id})`);
        createdCount++;
      } catch (error) {
        console.error(`❌ Failed to create "${eventData.title}":`, error.message);
        if (error.response?.data) {
          console.error('   Details:', JSON.stringify(error.response.data, null, 2));
        }
      }
    }

    console.log(`\n🎉 Successfully created ${createdCount} out of ${sampleEvents.length} events!`);

    if (createdCount > 0) {
      console.log('\n🔍 Verifying events...');
      const allEvents = await pb.collection('events').getFullList();
      console.log(`Found ${allEvents.length} events in database:`);

      allEvents.forEach((event, index) => {
        console.log(`${index + 1}. ${event.title || 'No title'} - ${event.location || 'No location'}`);
      });

      if (allEvents.length > 0 && allEvents[0].title) {
        console.log('\n🎊 SUCCESS! Events have proper data!');
        console.log('🌐 Your EventHub app should now work at: http://localhost:5175');
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response?.data) {
      console.error('Response data:', JSON.stringify(error.response.data, null, 2));
    }

    console.log('\n💡 Make sure you have:');
    console.log('1. Created the "events" collection with proper schema');
    console.log('2. Set the List and View rules to empty (public access)');
  }
}

addSampleEvents();