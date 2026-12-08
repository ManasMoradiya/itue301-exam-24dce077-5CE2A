require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await Doctor.deleteMany({});
    await User.deleteMany({});

    const doctors = await Doctor.insertMany([
      {
        name: 'Dr. Ananya Sharma',
        specialization: 'Cardiology',
        consultationFee: 800,
        isAvailable: true,
      },
      {
        name: 'Dr. Vikram Mehta',
        specialization: 'Dermatology',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Priya Nair',
        specialization: 'Orthopedics',
        consultationFee: 700,
        isAvailable: true,
      },
      {
        name: 'Dr. Rajesh Kulkarni',
        specialization: 'Neurology',
        consultationFee: 1000,
        isAvailable: false,
      },
    ]);

    const patientPassword = await bcrypt.hash('Patient@123', 10);
    const doctorPassword = await bcrypt.hash('Doctor@123', 10);

    await User.insertMany([
      {
        name: 'Rohan Patel',
        email: 'patient@medislot.com',
        password: patientPassword,
        phone: '9876543210',
        role: 'patient',
      },
      {
        name: 'Dr. Ananya Sharma',
        email: 'doctor@medislot.com',
        password: doctorPassword,
        phone: '9123456780',
        role: 'doctor',
      },
    ]);

    console.log(`Seeded ${doctors.length} doctors and 2 users successfully.`);
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
};

seedDatabase();
