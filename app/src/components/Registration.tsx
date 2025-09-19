import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { eventsService, registrationsService } from '../services/pocketbase';
import type { EventWithRegistrations } from '../types';

function Registration() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventWithRegistrations | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    participant_name: '',
    participant_email: '',
  });

  const [formErrors, setFormErrors] = useState({
    participant_name: '',
    participant_email: '',
  });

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

  const validateForm = () => {
    const errors = {
      participant_name: '',
      participant_email: '',
    };

    if (!formData.participant_name.trim()) {
      errors.participant_name = 'Name is required';
    } else if (formData.participant_name.trim().length < 2) {
      errors.participant_name = 'Name must be at least 2 characters';
    }

    if (!formData.participant_email.trim()) {
      errors.participant_email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.participant_email)) {
      errors.participant_email = 'Please enter a valid email address';
    }

    setFormErrors(errors);
    return !errors.participant_name && !errors.participant_email;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm() || !event?.id) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Check if already registered
      const isRegistered = await registrationsService.checkIfRegistered(event.id, formData.participant_email);
      if (isRegistered) {
        setError('You are already registered for this event with this email address.');
        setSubmitting(false);
        return;
      }

      // Check if event is full
      if (event.max_participants && (event.registrations_count || 0) >= event.max_participants) {
        setError('Sorry, this event is fully booked.');
        setSubmitting(false);
        return;
      }

      await registrationsService.create({
        event: event.id,
        participant_name: formData.participant_name.trim(),
        participant_email: formData.participant_email.trim(),
      });

      setSuccess(true);

      // Redirect after a short delay
      setTimeout(() => {
        navigate(`/events/${event.id}`);
      }, 2000);
    } catch (err) {
      setError('Registration failed. Please try again.');
      console.error('Error creating registration:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (formErrors[name as keyof typeof formErrors]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: '',
      }));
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

  if (error && !event) {
    return (
      <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-8 text-center">
        <div className="text-red-600 mb-4">
          <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.317 18.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <p className="text-gray-600">{error}</p>
        <Link
          to="/"
          className="mt-4 inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors duration-200"
        >
          Back to Events
        </Link>
      </div>
    );
  }

  if (!event) return null;

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-8 text-center">
          <div className="text-green-600 mb-4">
            <svg className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Registration Successful!</h2>
          <p className="text-gray-600 mb-6">
            Thank you for registering for <strong>{event.title}</strong>.
            You will receive a confirmation email shortly.
          </p>
          <p className="text-sm text-gray-500">
            Redirecting to event details...
          </p>
        </div>
      </div>
    );
  }

  if (isEventPast() || isEventFull()) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <Link
            to={`/events/${event.id}`}
            className="text-white/80 hover:text-white flex items-center text-sm"
          >
            <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Event
          </Link>
        </div>

        <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-8 text-center">
          <div className="text-orange-600 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.317 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Registration Unavailable</h2>
          <p className="text-gray-600">
            {isEventPast()
              ? 'This event has already passed and registration is no longer available.'
              : 'This event is fully booked and no longer accepting registrations.'
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link
          to={`/events/${event.id}`}
          className="text-white/80 hover:text-white flex items-center text-sm"
        >
          <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Event Details
        </Link>
      </div>

      <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg overflow-hidden">
        <div className="p-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Register for Event</h1>
          <h2 className="text-xl text-gray-600 mb-6">{event.title}</h2>

          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-start">
              <svg className="h-5 w-5 text-blue-600 mt-0.5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-blue-800 font-medium mb-1">Event Details</p>
                <p className="text-blue-700 text-sm">
                  {new Date(event.date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })} • {event.location}
                </p>
                {event.max_participants && (
                  <p className="text-blue-700 text-sm mt-1">
                    {(event.max_participants - (event.registrations_count || 0))} spots remaining
                  </p>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-red-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.317 18.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="participant_name" className="block text-sm font-medium text-gray-700 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                id="participant_name"
                name="participant_name"
                value={formData.participant_name}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  formErrors.participant_name ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
                placeholder="Enter your full name"
              />
              {formErrors.participant_name && (
                <p className="mt-1 text-sm text-red-600">{formErrors.participant_name}</p>
              )}
            </div>

            <div>
              <label htmlFor="participant_email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address *
              </label>
              <input
                type="email"
                id="participant_email"
                name="participant_email"
                value={formData.participant_email}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  formErrors.participant_email ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
                placeholder="Enter your email address"
              />
              {formErrors.participant_email && (
                <p className="mt-1 text-sm text-red-600">{formErrors.participant_email}</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-6 border-t">
              <Link
                to={`/events/${event.id}`}
                className="text-gray-600 hover:text-gray-800 font-medium"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-8 py-3 rounded-lg font-medium transition-colors duration-200 flex items-center"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Registering...
                  </>
                ) : (
                  <>
                    <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Complete Registration
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Registration;