import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsService } from '../services/pocketbase';
import type { Event } from '../types';

function EventsList() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const eventsList = await eventsService.getAll();
        setEvents(eventsList);
        setError(null);
      } catch (err: any) {
        // Only log unexpected errors, not auto-cancellation or connection interruptions
        if (!err?.message?.includes('autocancelled') && !err?.message?.includes('Connection interrupted')) {
          console.error('Error loading events:', err);
        }

        // Handle specific error cases
        if (err?.message?.includes('Connection interrupted')) {
          setError('Connection interrupted. Please check your internet connection.');
        } else if (err?.status === 404) {
          setError('Events database not found. Please contact support.');
        } else {
          setError('Failed to load events. Please try again later.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'conference': return 'bg-blue-100 text-blue-800';
      case 'workshop': return 'bg-green-100 text-green-800';
      case 'festival': return 'bg-purple-100 text-purple-800';
      case 'meetup': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Discover Events</h1>
          <p className="text-white/90 text-lg">Find and register for amazing events near you</p>
        </div>

        <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-8 text-center">
          <div className="text-red-600 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.317 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div>
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Discover Events</h1>
          <p className="text-white/90 text-lg">Find and register for amazing events near you</p>
        </div>

        <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-8 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 118 0v4m-9 0h10a2 2 0 012 2v10a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No Events Available</h3>
          <p className="text-gray-500">Check back later for exciting events!</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-white mb-4">Discover Events</h1>
        <p className="text-white/90 text-lg">Find and register for amazing events near you</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((event) => (
          <div
            key={event.id}
            className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300"
          >
            <div className="p-6">
              <div className="flex items-start justify-between mb-3">
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getCategoryColor(event.category)}`}
                >
                  {event.category}
                </span>
                <div className="text-sm text-gray-500">
                  {formatDate(event.date)}
                </div>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-2 line-clamp-2">
                {event.title}
              </h3>

              <div className="flex items-center text-gray-600 mb-3">
                <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="text-sm">{event.location}</span>
              </div>

              <p className="text-gray-600 mb-4 line-clamp-3">
                {event.description.replace(/<[^>]*>/g, '').substring(0, 120)}...
              </p>

              <div className="flex items-center justify-between">
                {event.max_participants && (
                  <div className="text-sm text-gray-500">
                    Max: {event.max_participants} people
                  </div>
                )}
                <Link
                  to={`/events/${event.id}`}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200"
                >
                  View Details
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default EventsList;