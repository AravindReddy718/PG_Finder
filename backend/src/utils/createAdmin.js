require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { User } = require('../models/User');


const createAdmin = async () => {
  const name = process.env.ADMIN_NAME || process.argv[2];
  const email = process.env.ADMIN_EMAIL || process.argv[3];
  const password = process.env.ADMIN_PASSWORD || process.argv[4];

  if (!name || !email || !password) {
    console.error(
      'Missing required admin inputs. Provide ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD env vars or CLI arguments.'
    );
    process.exit(1);
  }

  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/.test(password)) {
    console.error(
      'Admin password must be at least 8 characters and include uppercase, lowercase, and a number.'
    );
    process.exit(1);
  }

  try {
    await connectDB();
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      console.error(`A user with email ${normalizedEmail} already exists (role: ${existing.role}).`);
      process.exit(1);
    }

    const admin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'admin',
      accountStatus: 'active',
      ownerApprovalStatus: 'not_required',
      isVerified: true,
    });

    console.log(`Admin account created successfully: ${admin.email} (id: ${admin._id})`);
  } catch (error) {
    console.error('Failed to create admin account:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

createAdmin();
