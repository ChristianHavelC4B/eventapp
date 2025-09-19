#!/usr/bin/env node

const PocketBase = require('pocketbase').default || require('pocketbase');

const pb = new PocketBase('http://127.0.0.1:8090');

async function setupCollections() {
  try {
    console.log('🔐 Authenticating as admin...');

    // Authenticate as admin
    await pb.admins.authWithPassword('admin@eventapp.com', 'admin123456');
    console.log('✅ Admin authenticated successfully');

    console.log('\n📅 Creating events collection...');

    // Create events collection
    const eventsCollection = await pb.collections.create({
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
      ]
    });

    console.log('✅ Events collection created');

    console.log('📝 Creating registrations collection...');

    // Create registrations collection
    const registrationsCollection = await pb.collections.create({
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
      ]
    });

    console.log('✅ Registrations collection created');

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
      },
      {
        title: 'Summer Music Festival',
        description: '<p>Get ready for an unforgettable musical experience! Our Summer Music Festival features amazing local and international artists across multiple genres.</p><p>Food trucks, art installations, and activities for all ages. Don\'t miss this celebration of music and community!</p>',
        date: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Riverside Park, 321 Festival Grounds',
        category: 'festival',
        max_participants: 1000,
      },
      {
        title: 'Web Design Masterclass',
        description: '<p>Learn modern web design principles from industry professionals. This masterclass covers user experience design, visual hierarchy, color theory, and responsive design techniques.</p><p>Bring your laptop and get ready to create stunning web designs!</p>',
        date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Design Studio, 555 Creative Blvd',
        category: 'workshop',
        max_participants: 20,
      },
      {
        title: 'Startup Networking Evening',
        description: '<p>Connect with entrepreneurs, investors, and fellow startup enthusiasts in a relaxed evening atmosphere. Share your ideas, find potential co-founders, and learn about the local startup ecosystem.</p><p>Light refreshments and networking games included!</p>',
        date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
        location: 'Innovation Hub, 888 Startup Way',
        category: 'meetup',
        max_participants: 75,
      },
    ];

    // Add sample events
    for (const eventData of sampleEvents) {
      try {
        const event = await pb.collection('events').create(eventData);
        console.log(`✅ Created event: ${event.title}`);
      } catch (error) {
        console.error(`❌ Error creating event "${eventData.title}":`, error.message);
      }
    }

    console.log('\n🎯 Adding sample registrations...');

    // Get the first event to add some sample registrations
    const events = await pb.collection('events').getFullList({ limit: 2 });

    if (events.length > 0) {
      const sampleRegistrations = [
        {
          event: events[0].id,
          participant_name: 'John Doe',
          participant_email: 'john.doe@example.com',
          registration_date: new Date().toISOString()
        },
        {
          event: events[0].id,
          participant_name: 'Jane Smith',
          participant_email: 'jane.smith@example.com',
          registration_date: new Date().toISOString()
        },
        {
          event: events[1]?.id || events[0].id,
          participant_name: 'Bob Johnson',
          participant_email: 'bob.johnson@example.com',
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

    console.log('\n🎉 Setup completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   • Events collection created');
    console.log('   • Registrations collection created');
    console.log(`   • ${sampleEvents.length} sample events added`);
    console.log('   • 3 sample registrations added');
    console.log('\n🌐 Your EventHub app is now ready to use!');
    console.log('   • Frontend: http://localhost:5175');
    console.log('   • PocketBase Admin: http://127.0.0.1:8090/_/');
    console.log('   • Admin Login: admin@eventapp.com / admin123456');

  } catch (error) {
    console.error('❌ Error setting up collections:', error.message);
    if (error.response?.data) {
      console.error('Response data:', error.response.data);
    }
    process.exit(1);
  }
}

// Run setup
setupCollections();