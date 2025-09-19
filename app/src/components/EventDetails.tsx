import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { eventsService, registrationsService } from '../services/pocketbase';
import type { EventWithRegistrations, Registration } from '../types';

function EventDetails() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventWithRegistrations | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!id) {
        setError('Event ID not found');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const eventData = await eventsService.getById(id);
        setEvent(eventData);

        // Also fetch registrations for this event
        try {
          const registrationData = await registrationsService.getByEvent(id);
          setRegistrations(registrationData || []);
        } catch (regError: any) {
          // Only log unexpected errors, not auto-cancellation or 404s
          if (!regError?.message?.includes('autocancelled') && !regError?.message?.includes('Connection interrupted')) {
            console.warn('Failed to load registrations, continuing without participant list:', regError);
          }
          setRegistrations([]); // Continue without registrations rather than failing completely
        }

        setError(null);
      } catch (err: any) {
        setError('Failed to load event details. Please try again later.');
        // Only log unexpected errors, not auto-cancellation or connection interruptions
        if (!err?.message?.includes('autocancelled') && !err?.message?.includes('Connection interrupted')) {
          console.error('Error loading event:', err);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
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

  const isEventFull = () => {
    if (!event || !event.max_participants) return false;
    return (event.registrations_count || 0) >= event.max_participants;
  };

  const isEventPast = () => {
    if (!event) return false;
    return new Date(event.date) < new Date();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-8 text-center">
        <div className="text-red-600 mb-4">
          <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.317 18.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <p className="text-gray-600">{error || 'Event not found'}</p>
        <Link
          to="/"
          className="mt-4 inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors duration-200"
        >
          Back to Events
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Link
          to="/"
          className="text-white/80 hover:text-white flex items-center text-sm"
        >
          <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Events
        </Link>
      </div>

      <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg overflow-hidden">
        <div className="p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center space-x-3">
              <span
                className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${getCategoryColor(event.category)}`}
              >
                {event.category}
              </span>
              {isEventPast() && (
                <span className="inline-block px-4 py-2 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                  Past Event
                </span>
              )}
              {isEventFull() && !isEventPast() && (
                <span className="inline-block px-4 py-2 rounded-full text-sm font-medium bg-red-100 text-red-800">
                  Fully Booked
                </span>
              )}
            </div>
          </div>

          <h1 className="text-3xl font-bold text-gray-800 mb-4">
            {event.title}
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="flex items-center text-gray-600">
              <svg className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 118 0v4m-9 0h10a2 2 0 012 2v10a2 2 0 01-2-2V9a2 2 0 012-2z" />
              </svg>
              <div>
                <p className="font-medium">Date & Time</p>
                <p>{formatDate(event.date)}</p>
              </div>
            </div>

            <div className="flex items-center text-gray-600">
              <svg className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <div>
                <p className="font-medium">Location</p>
                <p>{event.location}</p>
              </div>
            </div>

            {event.max_participants && (
              <div className="flex items-center text-gray-600">
                <svg className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5 0a6 6 0 01-6 0" />
                </svg>
                <div>
                  <p className="font-medium">Capacity</p>
                  <p>{event.registrations_count || 0} / {event.max_participants} registered</p>
                </div>
              </div>
            )}

            <div className="flex items-center text-gray-600">
              <svg className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <div>
                <p className="font-medium">Registrations</p>
                <p>{event.registrations_count || 0} people registered</p>
              </div>
            </div>
          </div>

          <div className="border-t pt-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">About This Event</h2>
            <div
              className="text-gray-600 prose max-w-none"
              dangerouslySetInnerHTML={{ __html: event.description }}
            />
          </div>

          {registrations && registrations.length > 0 && (
            <div className="border-t pt-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Registered Participants ({registrations.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {registrations.map((registration, index) => {
                  // Defensive checks to prevent runtime errors
                  if (!registration || !registration.id) {
                    return null;
                  }

                  const participantName = registration.participant_name || 'Anonymous';
                  const participantEmail = registration.participant_email || '';
                  const registrationDate = registration.registration_date;

                  return (
                    <div
                      key={registration.id || index}
                      className="bg-gray-50 p-3 rounded-lg flex items-center space-x-3"
                    >
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-600">
                          {participantName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {participantName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {registrationDate ?
                            new Date(registrationDate).toLocaleDateString() :
                            'Registration date not available'
                          }
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-6 border-t">
            <Link
              to="/"
              className="text-gray-600 hover:text-gray-800 font-medium"
            >
              ← Browse Other Events
            </Link>

            {!isEventPast() && !isEventFull() ? (
              <Link
                to={`/events/${event.id}/register`}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 flex items-center"
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Register for Event
              </Link>
            ) : (
              <div className="text-gray-500 font-medium">
                {isEventPast() ? 'Event has passed' : 'Registration closed'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EventDetails;