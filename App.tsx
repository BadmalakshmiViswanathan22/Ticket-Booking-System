
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://127.0.0.1:8000';

type EventData = {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  event_date: string;
  price: number;
  total_seats: number;
  available_seats: number;
};

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem('eventbook_token') || ''
  );

  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isRegister, setIsRegister] = useState(false);

  const [events, setEvents] = useState<EventData[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [page, setPage] = useState('events');
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);

  const emptyForm = {
    event_code: '',
    name: '',
    venue: '',
    category: '',
    description: '',
    event_date: '',
    price: '',
    total_seats: '',
  };

  const [form, setForm] = useState(emptyForm);

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const getRole = (jwt: string) => {
    try {
      const payload = jwt.split('.')[1];
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(normalized)).role || '';
    } catch {
      return '';
    }
  };

  useEffect(() => {
    setRole(token ? getRole(token) : '');
    loadEvents();
  }, [token]);

  const loadEvents = async () => {
    try {
      const res = await axios.get(`${API}/events/`);
      setEvents(res.data);
    } catch {
      setMessage('Unable to load events. Check backend connection.');
    }
  };

  const loadBookings = async () => {
    try {
      const res = await axios.get(`${API}/bookings/my`, { headers });
      setBookings(res.data);
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Unable to load bookings.');
    }
  };

  const authenticate = async () => {
    try {
      if (isRegister) {
        await axios.post(`${API}/auth/register`, {
          name,
          email,
          password,
        });

        setMessage('Registration successful! Please log in.');
        setIsRegister(false);
      } else {
        const res = await axios.post(`${API}/auth/login`, {
          email,
          password,
        });

        const newToken = res.data.access_token;
        localStorage.setItem('eventbook_token', newToken);
        setToken(newToken);
        setMessage('Login successful!');
      }
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Authentication failed.');
    }
  };

  const logout = () => {
    localStorage.removeItem('eventbook_token');
    setToken('');
    setRole('');
    setBookings([]);
    setPage('events');
    setMessage('Logged out successfully.');
  };

  const bookTicket = async (id: number) => {
    const quantity = Number(prompt('Enter ticket quantity:'));

    if (!Number.isInteger(quantity) || quantity < 1) {
      setMessage('Please enter a valid ticket quantity.');
      return;
    }

    try {
      await axios.post(
        `${API}/bookings/${id}?quantity=${quantity}`,
        {},
        { headers }
      );

      setMessage('Tickets booked successfully!');
      loadEvents();
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Booking failed.');
    }
  };

  const cancelBooking = async (id: number) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    try {
      await axios.post(
        `${API}/bookings/${id}/cancel`,
        {},
        { headers }
      );

      setMessage('Booking cancelled successfully!');
      loadBookings();
      loadEvents();
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Cancellation failed.');
    }
  };

  const saveEvent = async () => {
    try {
      const eventData = {
        ...form,
        price: Number(form.price),
        total_seats: Number(form.total_seats),
        event_date: new Date(form.event_date).toISOString(),
      };

      if (editingId !== null) {
        await axios.put(
          `${API}/events/${editingId}`,
          eventData,
          { headers }
        );

        setMessage('Event updated successfully!');
      } else {
        await axios.post(
          `${API}/events/`,
          eventData,
          { headers }
        );

        setMessage('Event created successfully!');
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadEvents();
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Unable to save event.');
    }
  };

  const editEvent = (event: EventData) => {
    setEditingId(event.id);

    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      description: event.description,
      event_date: new Date(event.event_date).toISOString().slice(0, 16),
      price: String(event.price),
      total_seats: String(event.total_seats),
    });

    setPage('admin');
  };

  const deleteEvent = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return;
    }

    try {
      await axios.delete(`${API}/events/${id}`, { headers });
      setMessage('Event deleted successfully!');
      await loadEvents();
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Unable to delete event.');
    }
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch =
      event.name.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      !category || event.category === category;

    return matchesSearch && matchesCategory;
  });

  const categories = [...new Set(events.map(event => event.category))];

  const updateForm = (field: string, value: string) => {
    setForm(previous => ({ ...previous, [field]: value }));
  };

  const inputClass =
    'w-full p-3 mb-3 rounded-lg bg-slate-800 border border-slate-700 text-white';

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      <header className="flex flex-wrap justify-between items-center gap-4 p-6 bg-slate-900">
        <h1 className="text-2xl font-bold text-blue-400">
          EventBook
        </h1>

        <nav className="flex flex-wrap gap-4 items-center">
          <button onClick={() => setPage('events')}>Events</button>

          {token && (
            <button onClick={() => {
              setPage('bookings');
              loadBookings();
            }}>
              My Bookings
            </button>
          )}

          {token && role === 'admin' && (
            <button onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              setPage('admin');
            }}>
              Admin Dashboard
            </button>
          )}

          {token && (
            <button
              onClick={logout}
              className="text-red-400"
            >
              Logout
            </button>
          )}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto p-6">

        {message && (
          <div className="bg-slate-800 p-4 rounded-lg mb-6 flex justify-between">
            <p>{message}</p>
            <button onClick={() => setMessage('')}>✕</button>
          </div>
        )}

        {!token && (
          <section className="max-w-md mx-auto bg-slate-900 p-6 rounded-xl mb-10">
            <h2 className="text-2xl font-bold mb-5">
              {isRegister ? 'Create Account' : 'Welcome Back'}
            </h2>

            {isRegister && (
              <input
                className={inputClass}
                placeholder="Full name"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            )}

            <input
              className={inputClass}
              placeholder="Email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />

            <input
              className={inputClass}
              placeholder="Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />

            <button
              onClick={authenticate}
              className="w-full bg-blue-600 p-3 rounded-lg font-bold"
            >
              {isRegister ? 'Register' : 'Login'}
            </button>

            <p className="mt-4 text-center text-sm">
              {isRegister ? 'Already registered?' : 'New user?'}

              <button
                className="ml-2 text-blue-400"
                onClick={() => setIsRegister(!isRegister)}
              >
                {isRegister ? 'Login' : 'Register'}
              </button>
            </p>
          </section>
        )}

        {page === 'events' && (
          <>
            <h2 className="text-3xl font-bold mb-6">
              Discover Events
            </h2>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <input
                className={inputClass}
                placeholder="Search events..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <select
                className={inputClass}
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {filteredEvents.map(event => (
                <article
                  key={event.id}
                  className="bg-slate-900 p-6 rounded-xl"
                >
                  <h3 className="text-xl font-bold text-blue-400">
                    {event.name}
                  </h3>

                  <p className="mt-2">
                    {event.category} · {event.venue}
                  </p>

                  <p className="mt-2">
                    Date: {new Date(event.event_date).toLocaleString()}
                  </p>

                  <p className="mt-2">Price: ₹{event.price}</p>

                  <p className="mt-2">
                    Available seats: {event.available_seats}
                  </p>

                  {token && (
                    <button
                      disabled={event.available_seats < 1}
                      onClick={() => bookTicket(event.id)}
                      className="mt-4 bg-blue-600 px-5 py-2 rounded-lg disabled:opacity-40"
                    >
                      Book Tickets
                    </button>
                  )}

                  {role === 'admin' && (
                    <div className="flex gap-3 mt-4">
                      <button
                        onClick={() => editEvent(event)}
                        className="bg-yellow-600 px-4 py-2 rounded-lg"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteEvent(event.id)}
                        className="bg-red-600 px-4 py-2 rounded-lg"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              ))}

              {filteredEvents.length === 0 && (
                <p>No matching events found.</p>
              )}
            </div>
          </>
        )}

        {page === 'bookings' && (
          <>
            <h2 className="text-3xl font-bold mb-6">
              My Bookings
            </h2>

            {bookings.map(booking => (
              <article
                key={booking.booking_id}
                className="bg-slate-900 p-5 mb-4 rounded-xl"
              >
                <p>Booking ID: {booking.booking_id}</p>
                <p>Event ID: {booking.event_id}</p>
                <p>Tickets: {booking.quantity}</p>
                <p>Total: ₹{booking.total_price}</p>
                <p>Status: {booking.status}</p>

                {booking.status === 'booked' && (
                  <button
                    onClick={() => cancelBooking(booking.booking_id)}
                    className="mt-3 bg-red-600 px-4 py-2 rounded-lg"
                  >
                    Cancel Booking
                  </button>
                )}
              </article>
            ))}

            {bookings.length === 0 && (
              <p>No bookings found.</p>
            )}
          </>
        )}

        {page === 'admin' && role === 'admin' && (
          <section className="max-w-2xl mx-auto bg-slate-900 p-6 rounded-xl">
            <h2 className="text-3xl font-bold mb-6">
              Admin Dashboard
            </h2>

            <h3 className="text-xl font-semibold mb-4">
              {editingId ? 'Update Event' : 'Create New Event'}
            </h3>

            <input
              className={inputClass}
              placeholder="Event Code"
              value={form.event_code}
              onChange={e => updateForm('event_code', e.target.value)}
              disabled={editingId !== null}
            />

            <input
              className={inputClass}
              placeholder="Event Name"
              value={form.name}
              onChange={e => updateForm('name', e.target.value)}
            />

            <input
              className={inputClass}
              placeholder="Venue"
              value={form.venue}
              onChange={e => updateForm('venue', e.target.value)}
            />

            <input
              className={inputClass}
              placeholder="Category"
              value={form.category}
              onChange={e => updateForm('category', e.target.value)}
            />

            <textarea
              className={inputClass}
              placeholder="Description"
              value={form.description}
              onChange={e => updateForm('description', e.target.value)}
            />

            <label className="block mb-2">Event Date</label>

            <input
              type="datetime-local"
              className={inputClass}
              value={form.event_date}
              onChange={e => updateForm('event_date', e.target.value)}
            />

            <input
              type="number"
              min="0"
              step="0.01"
              className={inputClass}
              placeholder="Ticket Price"
              value={form.price}
              onChange={e => updateForm('price', e.target.value)}
            />

            <input
              type="number"
              min="1"
              className={inputClass}
              placeholder="Total Seats"
              value={form.total_seats}
              onChange={e => updateForm('total_seats', e.target.value)}
            />

            <div className="flex gap-3 flex-wrap">
              <button
                onClick={saveEvent}
                disabled={
                  !form.event_code.trim() ||
                  !form.name.trim() ||
                  !form.venue.trim() ||
                  !form.category.trim() ||
                  !form.event_date ||
                  form.price === '' ||
                  form.total_seats === '' ||
                  Number(form.price) < 0 ||
                  Number(form.total_seats) < 1 ||
                  !Number.isInteger(Number(form.total_seats))
                }
                className="bg-blue-600 px-5 py-3 rounded-lg disabled:opacity-40"
              >
                {editingId ? 'Update Event' : 'Create Event'}
              </button>

              <button
                onClick={() => {
                  setForm(emptyForm);
                  setEditingId(null);
                }}
                className="bg-slate-700 px-5 py-3 rounded-lg"
              >
                Clear
              </button>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}

export default App;
