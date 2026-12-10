import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const EMPTY_FORM = { title: '', club_name: '', date: '', venue: '', description: '' };

function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [clubFilter, setClubFilter] = useState('All');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/events`);
      if (!res.ok) {
        throw new Error(`API responded with status ${res.status}`);
      }
      const data = await res.json();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load events:', err);
      setLoadError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const clubNames = Array.from(new Set(events.map((evt) => evt.club_name).filter(Boolean))).sort();

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredEvents = events.filter((evt) => {
    const matchesClub = clubFilter === 'All' || evt.club_name === clubFilter;
    const searchable = `${evt.title} ${evt.venue} ${evt.description || ''}`.toLowerCase();
    return matchesClub && searchable.includes(normalizedSearch);
  });

  const openModal = () => {
    setSubmitError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setShowModal(false);
    setSubmitError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `API responded with status ${res.status}`);
      }
      setFormData(EMPTY_FORM);
      setShowModal(false);
      fetchEvents();
    } catch (err) {
      console.error('Failed to post event:', err);
      setSubmitError(err.message || 'Could not publish the event. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/events/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(`API responded with status ${res.status}`);
      }
      setEvents((prev) => prev.filter((evt) => evt.id !== id));
    } catch (err) {
      console.error('Failed to delete event:', err);
      setLoadError(`Could not delete the event: ${err.message}`);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <div>
          <h1>Campus Event Hub</h1>
          <p>Centralized Club Meetups, Workshops &amp; Gatherings</p>
        </div>
        <button className="btn-primary" onClick={openModal}>+ Post New Event</button>
      </header>

      <main className="content">
        {loadError && (
          <div className="error-banner" role="alert">
            <span>Could not load events: {loadError}</span>
            <button className="btn-retry" onClick={fetchEvents}>Retry</button>
          </div>
        )}

        {loading ? (
          <p className="status-text">Loading campus events...</p>
        ) : events.length === 0 ? (
          loadError ? null : (
            <div className="empty-state">
              <p>No upcoming events listed yet.</p>
            </div>
          )
        ) : (
          <>
            <div className="toolbar">
              <input
                type="search"
                className="search-input"
                placeholder="Search by title, venue, or description..."
                aria-label="Search events"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {clubNames.length > 0 && (
                <div className="club-filters">
                  <button
                    className={`club-pill ${clubFilter === 'All' ? 'active' : ''}`}
                    onClick={() => setClubFilter('All')}
                  >
                    All Clubs
                  </button>
                  {clubNames.map((club) => (
                    <button
                      key={club}
                      className={`club-pill ${clubFilter === club ? 'active' : ''}`}
                      onClick={() => setClubFilter(club)}
                    >
                      {club}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {filteredEvents.length === 0 ? (
              <div className="empty-state">
                <p>No events match your search or club filter.</p>
              </div>
            ) : (
              <div className="event-grid">
                {filteredEvents.map((evt) => (
                  <div key={evt.id} className="event-card">
                    <span className="club-badge">{evt.club_name}</span>
                    <h2>{evt.title}</h2>
                    <div className="meta-info">
                      <p><strong>📅 Date:</strong> {evt.date}</p>
                      <p><strong>📍 Venue:</strong> {evt.venue}</p>
                    </div>
                    {evt.description && <p className="description">{evt.description}</p>}
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(evt.id)}
                      aria-label={`Delete ${evt.title}`}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <h2>Add Campus Event</h2>
            <form onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder="Event Title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Club Name (e.g., Coding Club, Literary Society)"
                value={formData.club_name}
                onChange={(e) => setFormData({...formData, club_name: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Date & Time (e.g., Nov 10, 4:00 PM)"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Venue (e.g., Seminar Hall 2)"
                value={formData.venue}
                onChange={(e) => setFormData({...formData, venue: e.target.value})}
                required
              />
              <textarea
                placeholder="Event details or agenda..."
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
              {submitError && (
                <p className="form-error" role="alert">{submitError}</p>
              )}
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeModal} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Publishing...' : 'Publish Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
