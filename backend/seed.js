const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const User = require('./models/User');

  // Delete existing demo users
  await User.deleteMany({ email: { $in: ['admin@demo.com', 'user@demo.com'] } });

  // Hash passwords manually BEFORE creating
  const adminPass = await bcrypt.genSalt(10).then(salt => bcrypt.hash('admin123', salt));
  const userPass  = await bcrypt.genSalt(10).then(salt => bcrypt.hash('user123',  salt));

  // Insert directly — bypass the pre-save hook
  await User.collection.insertMany([
    {
      name: 'Admin User',
      email: 'admin@demo.com',
      password: adminPass,
      role: 'admin',
      qrToken: uuidv4(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      name: 'Test User',
      email: 'user@demo.com',
      password: userPass,
      role: 'user',
      qrToken: uuidv4(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ]);

  console.log('✅ Done! Users created successfully.');
  process.exit(0);
});