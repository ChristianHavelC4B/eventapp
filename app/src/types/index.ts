export interface Event {
  id?: string;
  title: string;
  description: string;
  date: string;
  location: string;
  category: 'conference' | 'workshop' | 'festival' | 'meetup' | 'other';
  max_participants?: number;
  image?: File;
  created?: string;
  updated?: string;
}

export interface Registration {
  id?: string;
  event: string;
  participant_name: string;
  participant_email: string;
  registration_date?: string;
  created?: string;
  updated?: string;
}

export interface EventWithRegistrations extends Event {
  registrations_count?: number;
}