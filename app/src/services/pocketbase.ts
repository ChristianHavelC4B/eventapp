import PocketBase from 'pocketbase';
import type { Event, Registration, EventWithRegistrations } from '../types';

const pb = new PocketBase('http://127.0.0.1:8090');

export const eventsService = {
  async getAll(): Promise<Event[]> {
    try {
      const records = await pb.collection('events').getFullList({
        sort: 'date',
      });
      return records as Event[];
    } catch (error: any) {
      // Only log unexpected errors, not common PocketBase auto-cancellation
      if (!error?.message?.includes('autocancelled') && error?.status !== 404) {
        console.error('Error fetching events:', error);
      }

      // Handle common PocketBase errors gracefully (suppress console logs for expected errors)
      if (error?.status === 404 || error?.message?.includes('not found')) {
        return [];
      }

      if (error?.status === 0 || error?.message?.includes('autocancelled')) {
        return [];
      }

      throw error;
    }
  },

  async getById(id: string): Promise<EventWithRegistrations> {
    try {
      const event = await pb.collection('events').getOne(id) as Event;

      // Get registration count with robust error handling
      let registrations_count = 0;
      try {
        // Try server-side filtering first
        const registrations = await pb.collection('registrations').getFullList({
          filter: `event = "${id}"`,
        });
        registrations_count = registrations.length;
      } catch (regError: any) {
        // Only log unexpected errors, not autocancellation or 404s
        if (!regError?.message?.includes('autocancelled') && regError?.status !== 404) {
          console.warn('Server-side registration count failed, trying fallback:', regError.message);
        }

        try {
          // Fallback: get all and filter client-side
          const allRegistrations = await pb.collection('registrations').getFullList();
          const eventRegistrations = allRegistrations.filter((reg: any) =>
            reg.event === id || reg.evant === id
          );
          registrations_count = eventRegistrations.length;
          console.log(`Fallback registration count: ${registrations_count}`);
        } catch (fallbackError: any) {
          // Only log unexpected errors
          if (!fallbackError?.message?.includes('autocancelled') && fallbackError?.status !== 404) {
            console.warn('Registration count fallback also failed:', fallbackError);
          }
          registrations_count = 0; // Default to 0 if all methods fail
        }
      }

      return {
        ...event,
        registrations_count,
      };
    } catch (error: any) {
      // Only log unexpected errors, not common PocketBase auto-cancellation or 404s
      if (!error?.message?.includes('autocancelled') && error?.status !== 404) {
        console.error('Error fetching event:', error);
      }

      if (error?.status === 0 || error?.message?.includes('autocancelled')) {
        throw new Error('Connection interrupted');
      }

      throw error;
    }
  },

  async create(eventData: Omit<Event, 'id' | 'created' | 'updated'>): Promise<Event> {
    try {
      const record = await pb.collection('events').create(eventData);
      return record as Event;
    } catch (error) {
      console.error('Error creating event:', error);
      throw error;
    }
  },
};

export const registrationsService = {
  async create(registrationData: Omit<Registration, 'id' | 'created' | 'updated' | 'registration_date'>): Promise<Registration> {
    try {
      const data = {
        ...registrationData,
        registration_date: new Date().toISOString(),
      };
      const record = await pb.collection('registrations').create(data);
      return record as Registration;
    } catch (error: any) {
      // Only log unexpected errors, not common PocketBase auto-cancellation
      if (!error?.message?.includes('autocancelled')) {
        console.error('Error creating registration:', error);
      }

      if (error?.status === 0 || error?.message?.includes('autocancelled')) {
        throw new Error('Connection interrupted. Please try again.');
      }

      throw error;
    }
  },

  async getByEvent(eventId: string): Promise<Registration[]> {
    try {
      // Try to filter server-side first
      const records = await pb.collection('registrations').getFullList({
        filter: `event = "${eventId}"`,
        sort: 'registration_date',
      });
      return records as Registration[];
    } catch (error: any) {
      // Only log unexpected errors, not autocancellation or 404s
      if (!error?.message?.includes('autocancelled') && error?.status !== 404) {
        console.error('Server-side filtering failed, falling back to client-side filtering:', error.message);
      }

      try {
        // Fallback: Get all registrations and filter client-side
        const allRecords = await pb.collection('registrations').getFullList();
        const filteredRecords = allRecords.filter((record: any) =>
          record.event === eventId || record.evant === eventId // Handle both field names
        );

        // Sort client-side
        filteredRecords.sort((a: any, b: any) => {
          const dateA = new Date(a.registration_date || '1970-01-01');
          const dateB = new Date(b.registration_date || '1970-01-01');
          return dateA.getTime() - dateB.getTime();
        });

        return filteredRecords as Registration[];
      } catch (fallbackError: any) {
        // Only log unexpected errors
        if (!fallbackError?.message?.includes('autocancelled') && fallbackError?.status !== 404) {
          console.error('Fallback also failed:', fallbackError);
        }

        if (fallbackError?.status === 404 || fallbackError?.message?.includes('not found')) {
          return [];
        }

        if (fallbackError?.status === 0 || fallbackError?.message?.includes('autocancelled')) {
          return [];
        }

        // Return empty array instead of throwing to prevent page crashes
        return [];
      }
    }
  },

  async checkIfRegistered(eventId: string, email: string): Promise<boolean> {
    try {
      const records = await pb.collection('registrations').getFullList({
        filter: `event = "${eventId}" && participant_email = "${email}"`,
      });
      return records.length > 0;
    } catch (error: any) {
      // Only log unexpected errors
      if (!error?.message?.includes('autocancelled') && error?.status !== 404) {
        console.error('Server-side registration check failed, using client-side fallback:', error.message);
      }

      try {
        // Fallback: Get all registrations and check client-side
        const allRecords = await pb.collection('registrations').getFullList();
        const matchingRecords = allRecords.filter((record: any) =>
          (record.event === eventId || record.evant === eventId) &&
          record.participant_email === email
        );
        return matchingRecords.length > 0;
      } catch (fallbackError: any) {
        // Only log unexpected errors
        if (!fallbackError?.message?.includes('autocancelled') && fallbackError?.status !== 404) {
          console.error('Registration check fallback failed:', fallbackError);
        }
        // Default to false for safety if we can't check
        return false;
      }
    }
  },
};

export default pb;