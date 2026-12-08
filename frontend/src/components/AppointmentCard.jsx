const STATUS_COLORS = {
  booked: '#2563eb',            // blue
  'checked-in': '#0d9488',      // teal
  'in-consultation': '#ea580c', // orange
  completed: '#16a34a',         // green
  cancelled: '#6b7280',         // grey
};

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const AppointmentCard = ({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) => {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <div className="card appointment-card">
      <div className="appointment-card-header">
        <strong>#{appointmentNo}</strong>
        <div>
          <span className="badge" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
      </div>

      <div className="appointment-detail">
        <span className="appointment-detail-icon">D</span>
        <span className="appointment-detail-label">Doctor</span>
        <span className="appointment-detail-value">{doctorName}</span>
      </div>
      <div className="appointment-detail">
        <span className="appointment-detail-icon">C</span>
        <span className="appointment-detail-label">Date and time</span>
        <span className="appointment-detail-value">{formatDateDDMMYYYY(date)} · {timeSlot}</span>
      </div>
      <div className="appointment-detail">
        <span className="appointment-detail-icon">₹</span>
        <span className="appointment-detail-label">{visitType === 'video' ? 'Video visit' : 'In-person visit'}</span>
        <span className="appointment-detail-value">₹{fee}</span>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel && onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
};

export default AppointmentCard;
