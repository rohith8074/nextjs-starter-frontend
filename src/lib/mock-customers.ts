export interface Customer {
  id: string;
  name: string;
  industry: string;
  status: "Active" | "Pending" | "Completed" | "At Risk";
  spend: number;
  contactName: string;
  contactEmail: string;
  lastActivity: string;
  projectsCount: number;
  location: string;
}

export const MOCK_CUSTOMERS: Customer[] = [
  { id: "c-101", name: "Live Nation Entertainment", industry: "Events & Entertainment", status: "Active", spend: 14500000, contactName: "Sarah Jenkins", contactEmail: "sarah.j@livenation.example.com", lastActivity: "2 hours ago", projectsCount: 14, location: "Beverly Hills, CA" },
  { id: "c-102", name: "AEG Presents", industry: "Events & Entertainment", status: "Active", spend: 9200000, contactName: "Marcus Thorne", contactEmail: "m.thorne@aeg.example.com", lastActivity: "1 day ago", projectsCount: 8, location: "Los Angeles, CA" },
  { id: "c-103", name: "Spotify Live", industry: "Music Streaming", status: "Pending", spend: 3400000, contactName: "Elena Rodriguez", contactEmail: "erodriguez@spotify.example.com", lastActivity: "3 days ago", projectsCount: 3, location: "New York, NY" },
  { id: "c-104", name: "Universal Music Group", industry: "Record Label", status: "Active", spend: 18750000, contactName: "David Chen", contactEmail: "d.chen@umg.example.com", lastActivity: "5 hours ago", projectsCount: 22, location: "Santa Monica, CA" },
  { id: "c-105", name: "Sony Music", industry: "Record Label", status: "At Risk", spend: 8100000, contactName: "James Wilson", contactEmail: "j.wilson@sonymusic.example.com", lastActivity: "2 weeks ago", projectsCount: 6, location: "New York, NY" },
  { id: "c-106", name: "Warner Music Group", industry: "Record Label", status: "Completed", spend: 4200000, contactName: "Anna Smith", contactEmail: "anna.smith@wmg.example.com", lastActivity: "1 month ago", projectsCount: 2, location: "London, UK" },
  { id: "c-107", name: "Ticketmaster UK", industry: "Ticketing", status: "Active", spend: 11500000, contactName: "Tom Hardy", contactEmail: "thardy@ticketmaster.co.uk", lastActivity: "4 hours ago", projectsCount: 9, location: "London, UK" },
  { id: "c-108", name: "Coachella Valley Music", industry: "Festivals", status: "Active", spend: 23000000, contactName: "Paul Tollett", contactEmail: "paul@goldenvoice.example.com", lastActivity: "1 hour ago", projectsCount: 1, location: "Indio, CA" },
  { id: "c-109", name: "Glastonbury Festivals", industry: "Festivals", status: "Pending", spend: 6500000, contactName: "Emily Eavis", contactEmail: "e.eavis@glastonbury.example.com", lastActivity: "4 days ago", projectsCount: 2, location: "Somerset, UK" },
  { id: "c-110", name: "Madison Square Garden", industry: "Venues", status: "Active", spend: 17800000, contactName: "James Dolan", contactEmail: "jdolan@msg.example.com", lastActivity: "12 hours ago", projectsCount: 11, location: "New York, NY" },
  { id: "c-111", name: "O2 Arena", industry: "Venues", status: "Active", spend: 12400000, contactName: "Steve Sayer", contactEmail: "s.sayer@o2.example.com", lastActivity: "1 day ago", projectsCount: 7, location: "London, UK" },
  { id: "c-112", name: "Lollapalooza", industry: "Festivals", status: "Completed", spend: 5500000, contactName: "Perry Farrell", contactEmail: "perry@lolla.example.com", lastActivity: "2 months ago", projectsCount: 1, location: "Chicago, IL" },
  { id: "c-113", name: "Tomorrowland", industry: "Festivals", status: "At Risk", spend: 9800000, contactName: "Michiel Beers", contactEmail: "m.beers@tomorrowland.example.com", lastActivity: "1 week ago", projectsCount: 3, location: "Boom, Belgium" },
];
