import { eventsService } from '../services/pocketbase';

const sampleEvents = [
  {
    title: 'React & TypeScript Workshop',
    description: '<p>Join us for an intensive hands-on workshop where you\'ll learn to build modern web applications using React with TypeScript. We\'ll cover component architecture, state management, and best practices for type-safe development.</p><p>Perfect for developers looking to level up their frontend skills!</p>',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week from now
    location: 'Tech Hub Downtown, 123 Innovation St, Suite 500',
    category: 'workshop' as const,
    max_participants: 25,
  },
  {
    title: 'Annual Tech Conference 2024',
    description: '<p>The biggest technology conference of the year is back! Join industry leaders, innovative startups, and fellow developers for two days of inspiring talks, networking opportunities, and hands-on workshops.</p><p>Featured speakers include leading experts from major tech companies and successful startup founders.</p><p>Topics covered: AI/ML, Web Development, Mobile Apps, DevOps, and Emerging Technologies.</p>',
    date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 1 month from now
    location: 'Convention Center, 456 Conference Ave',
    category: 'conference' as const,
    max_participants: 500,
  },
  {
    title: 'Local Developers Meetup',
    description: '<p>Monthly meetup for local developers to connect, share experiences, and learn from each other. This month we\'re focusing on modern web development trends and career growth strategies.</p><p>Bring your questions, ideas, and enthusiasm!</p>',
    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 2 weeks from now
    location: 'Coffee & Code Cafe, 789 Developer Lane',
    category: 'meetup' as const,
    max_participants: 30,
  },
  {
    title: 'Summer Music Festival',
    description: '<p>Get ready for an unforgettable musical experience! Our Summer Music Festival features amazing local and international artists across multiple genres.</p><p>Food trucks, art installations, and activities for all ages. Don\'t miss this celebration of music and community!</p>',
    date: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(), // 2 months from now
    location: 'Riverside Park, 321 Festival Grounds',
    category: 'festival' as const,
    max_participants: 1000,
  },
  {
    title: 'Web Design Masterclass',
    description: '<p>Learn modern web design principles from industry professionals. This masterclass covers user experience design, visual hierarchy, color theory, and responsive design techniques.</p><p>Bring your laptop and get ready to create stunning web designs!</p>',
    date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(), // 3 weeks from now
    location: 'Design Studio, 555 Creative Blvd',
    category: 'workshop' as const,
    max_participants: 20,
  },
  {
    title: 'Startup Networking Evening',
    description: '<p>Connect with entrepreneurs, investors, and fellow startup enthusiasts in a relaxed evening atmosphere. Share your ideas, find potential co-founders, and learn about the local startup ecosystem.</p><p>Light refreshments and networking games included!</p>',
    date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(), // 1.5 months from now
    location: 'Innovation Hub, 888 Startup Way',
    category: 'meetup' as const,
    max_participants: 75,
  },
];

export const seedDatabase = async () => {
  try {
    console.log('Seeding database with sample events...');

    for (const eventData of sampleEvents) {
      try {
        await eventsService.create(eventData);
        console.log(`Created event: ${eventData.title}`);
      } catch (error) {
        console.error(`Error creating event "${eventData.title}":`, error);
      }
    }

    console.log('Database seeding completed!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

// Run seed function if called directly
if (typeof window !== 'undefined' && (window as any).seedDatabase) {
  (window as any).seedDatabase = seedDatabase;
}