#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

const pb = new PocketBase('http://127.0.0.1:8090');

async function resetCollections() {
  try {
    console.log('🔐 Authenticating as admin...');

    // Authenticate as admin
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated successfully');

    console.log('\n🗑️ Deleting existing collections...');

    // Get all collections
    const collections = await pb.collections.getFullList();

    // Delete registrations first (due to relations)
    const registrationsCollection = collections.find(c => c.name === 'registrations');
    if (registrationsCollection) {
      await pb.collections.delete(registrationsCollection.id);
      console.log('✅ Deleted registrations collection');
    }

    // Delete events collection
    const eventsCollection = collections.find(c => c.name === 'events');
    if (eventsCollection) {
      await pb.collections.delete(eventsCollection.id);
      console.log('✅ Deleted events collection');
    }

    console.log('\n📅 Creating fresh events collection...');

    // Create events collection with proper schema
    const newEventsCollection = await pb.collections.create({
      name: 'events',
      type: 'base',
      schema: [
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
          type: 'editor',
          required: true,
          options: {}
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
      ],
      // Set permissions for public read access
      listRule: '',
      viewRule: '',
      createRule: null,
      updateRule: null,
      deleteRule: null
    });

    console.log('✅ Events collection created with ID:', newEventsCollection.id);

    console.log('📝 Creating fresh registrations collection...');

    // Create registrations collection
    const newRegistrationsCollection = await pb.collections.create({
      name: 'registrations',
      type: 'base',
      schema: [
        {
          name: 'event',
          type: 'relation',
          required: true,
          options: {
            collectionId: newEventsCollection.id,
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
      // Set permissions
      listRule: null,
      viewRule: null,
      createRule: '',
      updateRule: null,
      deleteRule: null
    });

    console.log('✅ Registrations collection created with ID:', newRegistrationsCollection.id);

    console.log('\n🌱 Adding sample events...');

    // Sample events data
    const sampleEvents = [
      {
        title: 'React & TypeScript Workshop',
        description: '<p>Join us for an intensive hands-on workshop where you\'ll learn to build modern web applications using React with TypeScript. We\'ll cover component architecture, state management, and best practices for type-safe development.</p><p>Perfect for developers looking to level up their frontend skills!</p>',
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Tech Hub Downtown, 123 Innovation St, Suite 500',
        category: 'workshop',
        max_participants: 25,
      },
      {
        title: 'Annual Tech Conference 2024',
        description: '<p>The biggest technology conference of the year is back! Join industry leaders, innovative startups, and fellow developers for two days of inspiring talks, networking opportunities, and hands-on workshops.</p><p>Featured speakers include leading experts from major tech companies and successful startup founders.</p><p>Topics covered: AI/ML, Web Development, Mobile Apps, DevOps, and Emerging Technologies.</p>',
        date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Convention Center, 456 Conference Ave',
        category: 'conference',
        max_participants: 500,
      },
      {
        title: 'Local Developers Meetup',
        description: '<p>Monthly meetup for local developers to connect, share experiences, and learn from each other. This month we\'re focusing on modern web development trends and career growth strategies.</p><p>Bring your questions, ideas, and enthusiasm!</p>',
        date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Coffee & Code Cafe, 789 Developer Lane',
        category: 'meetup',
        max_participants: 30,
      }
    ];

    // Add sample events
    let createdEvents = [];
    for (const eventData of sampleEvents) {
      try {
        console.log(`Creating event: ${eventData.title}`);
        const event = await pb.collection('events').create(eventData);
        createdEvents.push(event);
        console.log(`✅ Created event: ${event.title} (ID: ${event.id})`);

        // Verify the event was created properly
        const verifyEvent = await pb.collection('events').getOne(event.id);
        console.log(`   Verification - Title: ${verifyEvent.title}, Category: ${verifyEvent.category}`);
      } catch (error) {
        console.error(`❌ Error creating event "${eventData.title}":`, error.message);
        console.error('Error details:', error.response?.data || error);
      }
    }

    if (createdEvents.length > 0) {
      console.log('\n🎯 Adding sample registrations...');

      const sampleRegistrations = [
        {
          event: createdEvents[0].id,
          participant_name: 'John Doe',
          participant_email: 'john.doe@example.com',
          registration_date: new Date().toISOString()
        },
        {
          event: createdEvents[0].id,
          participant_name: 'Jane Smith',
          participant_email: 'jane.smith@example.com',
          registration_date: new Date().toISOString()
        }
      ];

      for (const regData of sampleRegistrations) {
        try {
          await pb.collection('registrations').create(regData);
          console.log(`✅ Created registration for: ${regData.participant_name}`);
        } catch (error) {
          console.error(`❌ Error creating registration for "${regData.participant_name}":`, error.message);
        }
      }
    }

    // Final verification
    console.log('\n🔍 Final verification...');
    const finalEvents = await pb.collection('events').getFullList();
    console.log(`\nFound ${finalEvents.length} events in database:`);
    finalEvents.forEach((event, index) => {
      console.log(`${index + 1}. ${event.title} - ${event.location} (${event.category})`);
    });

    console.log('\n🎉 Collections reset and setup completed!');
    console.log('\n🌐 Try refreshing http://localhost:5175 now!');

  } catch (error) {
    console.error('❌ Error resetting collections:', error.message);
    if (error.response?.data) {
      console.error('Response data:', error.response.data);
    }
    process.exit(1);
  }
}

// Run reset
resetCollections();