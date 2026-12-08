import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const DoctorPanel = () => {
  const { role } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;

    const loadDoctorData = async () => {
      try {
        const [docRes, apptRes] = await Promise.all([
          api.get('/doctors'),
          api.get('/appointments'),
        ]);
        setDoctors(docRes.data.doctors || []);
        setAppointments(apptRes.data.appointments || []);
      } catch (err) {
        setMessage(err.response?.data?.message || 'Error loading doctor tools');
      }
    };
    loadDoctorData();
  }, [role]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const toggleAvailability = async (doctorId) => {
    try {
      const res = await api.patch(`/doctors/${doctorId}`);
      const updated = res.data.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
      setMessage(res.data.message);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to update availability');
    }
  };

  const advanceStatus = async (apptId, nextStatus) => {
    try {
      const res = await api.patch(`/appointments/${apptId}/status`, {
        status: nextStatus,
      });
      const updated = res.data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
      setMessage(res.data.message);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Doctor panel</h1>
          <p>Manage availability and consultation stages.</p>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>
          Doctor Availability Controls
        </h3>
        {doctors.map((doc) => (
          <div
            key={doc._id}
            className="panel-card-row"
          >
            <div>
              <strong>{doc.name}</strong> ({doc.specialization}) —{' '}
              <span className="status-dot" style={{ color: doc.isAvailable ? '#08785f' : '#b42318' }}>
                {doc.isAvailable ? 'Available' : 'Unavailable'}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => toggleAvailability(doc._id)}
            >
              Toggle Availability
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>
          Patient Visit Status Updates
        </h3>
        {appointments.length === 0 ? (
          <p>No scheduled appointments yet.</p>
        ) : (
          appointments.map((appt) => {
            const nextStep = NEXT_STATUS[appt.status];
            return (
              <div
                key={appt._id}
                className="panel-card-row"
              >
                <div>
                  <strong>#{appt.appointmentNo}</strong> —{' '}
                  {appt.patientId?.name || 'Patient'} with{' '}
                  {appt.doctorId?.name || 'Doctor'} ({appt.timeSlot}) | Status:{' '}
                  <strong>{appt.status}</strong>
                </div>
                {nextStep && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => advanceStatus(appt._id, nextStep)}
                  >
                    Move to {nextStep}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default DoctorPanel;
