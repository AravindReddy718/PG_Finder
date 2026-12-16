require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { User } = require('../models/User');

const migrateUserStatuses = async () => {
  const stats = {
    tenantsUpdated: 0,
    adminsUpdated: 0,
    ownersMigratedToPending: 0,
    ownersNormalized: 0,
    alreadyCompliant: 0,
  };

  try {
    await connectDB();

    const rawUsers = await User.collection.find({}).toArray();

    for (const doc of rawUsers) {
      if (doc.role === 'tenant' || doc.role === 'admin') {
        const needsUpdate =
          doc.accountStatus !== 'active' || doc.ownerApprovalStatus !== 'not_required';

        if (!needsUpdate) {
          stats.alreadyCompliant += 1;
          continue;
        }

        await User.collection.updateOne(
          { _id: doc._id },
          {
            $set: {
              accountStatus: 'active',
              ownerApprovalStatus: 'not_required',
            },
          }
        );

        if (doc.role === 'tenant') stats.tenantsUpdated += 1;
        else stats.adminsUpdated += 1;
        continue;
      }

      if (doc.role === 'owner') {
        
        if (!doc.ownerApprovalStatus || !doc.accountStatus) {
          const isExplicitlyApproved =
            doc.ownerApprovalStatus === 'approved' || Boolean(doc.ownerApprovedAt);
          const isExplicitlyRejected =
            doc.ownerApprovalStatus === 'rejected' || doc.accountStatus === 'rejected';

          if (isExplicitlyApproved) {
            await User.collection.updateOne(
              { _id: doc._id },
              {
                $set: {
                  role: 'owner',
                  accountStatus: 'active',
                  ownerApprovalStatus: 'approved',
                },
              }
            );
            stats.ownersNormalized += 1;
          } else if (isExplicitlyRejected) {
            await User.collection.updateOne(
              { _id: doc._id },
              {
                $set: {
                  role: 'owner',
                  accountStatus: 'rejected',
                  ownerApprovalStatus: 'rejected',
                },
              }
            );
            stats.ownersNormalized += 1;
          } else {
            await User.collection.updateOne(
              { _id: doc._id },
              {
                $set: {
                  role: 'owner',
                  accountStatus: 'pending',
                  ownerApprovalStatus: 'pending',
                  ownerApprovedAt: null,
                  ownerApprovedBy: null,
                  ownerRejectionReason: doc.ownerRejectionReason || '',
                },
                $inc: { tokenVersion: 1 },
              }
            );
            stats.ownersMigratedToPending += 1;
          }
          continue;
        }

        stats.alreadyCompliant += 1;
      }
    }

    console.log('User status migration complete:', JSON.stringify(stats));
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

migrateUserStatuses();
