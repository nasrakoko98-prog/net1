
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = 'admin@netpulse.io';
    const password = 'PASSWORD123!';

    let admin = await User.findOne({ email });

    if (admin) {
      console.log('Admin account already exists');
      process.exit(0);
    }

    admin = await User.create({
      name: 'System Administrator',
      email,
      password,
      role: 'admin',
      department: 'IT Operations',
      status: 'active',
    });

    console.log('Admin account created successfully');
    console.log('Email:', email);
    console.log('Password:', password);

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

createAdmin();
