const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload;
    const formattedDate = new Date(date).toISOString().split('T')[0];

    console.log(
      `[REMINDER] start | Appointment: ${appointmentNo} | Doctor: ${doctorName} | Slot: ${formattedDate} ${timeSlot} | ${new Date().toISOString()}`
    );

    // Simulate 2-second asynchronous SMS reminder processing
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done  | Appointment: ${appointmentNo} | SMS sent | ${new Date().toISOString()}`
    );
  } catch (err) {
    // Catch and log errors so background listener never crashes the server
    console.error(`[REMINDER] error | ${err.message}`);
  }
});
