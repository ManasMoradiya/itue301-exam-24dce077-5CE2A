import { useEffect, useState } from 'react';
import api from '../api/axiosInstance';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const BookAppointmentPage = () => {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookedNo, setBookedNo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/doctors');
        const list = res.data.doctors || [];
        setDoctors(list);
        if (list.length > 0) {
          setDoctorId(list[0]._id);
        }
      } catch (err) {
        setError('Unable to load doctors list.');
      } finally {
        setLoadingDoctors(false);
      }
    };

    fetchDoctors();
  }, []);

  // Derive payable fee during render (not stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const res = await api.post('/appointments', {
        doctorId,
        date,
        timeSlot,
        visitType,
      });
      setBookedNo(res.data.appointment.appointmentNo);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to book appointment. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Book an appointment</h1>
          <p>Choose a specialist and a time that works for you.</p>
        </div>
      </div>

      <div className="booking-layout">
        <div className="card">

        {bookedNo && (
          <div className="alert alert-success">
            Appointment booked! Your Appointment No is{' '}
            <strong>{bookedNo}</strong>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {loadingDoctors ? (
          <p>Loading available doctors...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Select Doctor</label>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Appointment Date</label>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Time Slot</label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Visit Type</label>
              <select
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                required
              >
                <option value="in-person">In-Person (100% Fee)</option>
                <option value="video">Video Consultation (20% Off)</option>
              </select>
            </div>

            <div className="fee-preview">
              <span>Estimated payable fee</span>
              <strong>₹{payableFee}</strong>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        )}
        </div>

        <aside className="card booking-summary">
          <h3>Appointment summary</h3>
          <div className="summary-row">
            <span>Doctor</span>
            <strong>{selectedDoctor?.name || 'Not selected'}</strong>
          </div>
          <div className="summary-row">
            <span>Specialty</span>
            <strong>{selectedDoctor?.specialization || '-'}</strong>
          </div>
          <div className="summary-row">
            <span>Date</span>
            <strong>{date || 'Choose date'}</strong>
          </div>
          <div className="summary-row">
            <span>Time</span>
            <strong>{timeSlot}</strong>
          </div>
          <div className="summary-row">
            <span>Visit</span>
            <strong>{visitType === 'video' ? 'Video' : 'In-person'}</strong>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default BookAppointmentPage;
