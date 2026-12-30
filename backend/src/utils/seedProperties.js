require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { isCloudinaryConfigured } = require('../config/cloudinary');
const { uploadImageBuffer, deleteCloudinaryAssets, CLOUDINARY_FOLDERS } = require('./cloudinaryUpload');
const { User } = require('../models/User');
const { Property } = require('../models/Property');
const SEED_PROPERTIES = require('./seedPropertiesData');

const ASSET_DIR = path.join(__dirname, 'seed-assets');
const ASSET_FILES = {
  single: 'single.jpg',
  twin: 'twin.jpg',
  common: 'common.jpg',
  exterior: 'exterior.jpg',
};

const parseCliArgs = (argv) => {
  const args = {};
  for (const raw of argv) {
    if (raw === '--allow-production') {
      args.allowProduction = true;
    } else if (raw.startsWith('--count=')) {
      args.count = Number(raw.slice('--count='.length));
    } else if (raw.startsWith('--owner=')) {
      args.ownerEmail = raw.slice('--owner='.length).trim();
    }
  }
  return args;
};

const loadAssetBuffers = () => {
  const buffers = {};
  for (const [key, filename] of Object.entries(ASSET_FILES)) {
    const filePath = path.join(ASSET_DIR, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing seed image asset: ${filePath}`);
    }
    buffers[key] = fs.readFileSync(filePath);
  }
  return buffers;
};

const seedProperties = async () => {
  const cli = parseCliArgs(process.argv.slice(2));
  const allowProd = cli.allowProduction || process.env.ALLOW_PRODUCTION_SEED === 'true';

  if (process.env.NODE_ENV === 'production' && !allowProd) {
    console.error(
      'Refusing to run seed script in production environment (NODE_ENV=production). Pass --allow-production to override.'
    );
    process.exitCode = 1;
    return;
  }

  const requestedCountRaw = cli.count ?? (process.env.SEED_COUNT ? Number(process.env.SEED_COUNT) : 30);
  if (!Number.isInteger(requestedCountRaw) || requestedCountRaw < 1) {
    console.error('SEED_COUNT / --count must be a positive integer.');
    process.exitCode = 1;
    return;
  }
  const targetCount = Math.min(requestedCountRaw, SEED_PROPERTIES.length);
  if (requestedCountRaw > SEED_PROPERTIES.length) {
    console.warn(
      `Requested ${requestedCountRaw} listings; capping at ${SEED_PROPERTIES.length} curated templates.`
    );
  }

  if (!isCloudinaryConfigured()) {
    console.error(
      'Cloudinary credentials are not configured in backend/.env. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
    process.exitCode = 1;
    return;
  }

  const assetBuffers = loadAssetBuffers();
  const targetOwnerEmail = cli.ownerEmail || process.env.SEED_OWNER_EMAIL || '';

  const summary = {
    targetCount,
    inserted: 0,
    skipped: 0,
    failed: 0,
    byCity: {},
  };

  try {
    await connectDB();

    const ownerQuery = {
      role: 'owner',
      accountStatus: 'active',
      ownerApprovalStatus: 'approved',
    };
    if (targetOwnerEmail) {
      ownerQuery.email = targetOwnerEmail.toLowerCase();
    }

    const approvedOwners = await User.find(ownerQuery).select('name email phone');
    if (approvedOwners.length === 0) {
      console.error(
        'No approved PG Owner accounts found in MongoDB.\n' +
          'To seed properties safely without inventing fake accounts:\n' +
          '1. Register a PG Owner account via /register (or Google Sign-In).\n' +
          '2. Approve that Owner account from an Admin account at /admin/owner-applications.\n' +
          '3. Optionally target a specific approved owner with SEED_OWNER_EMAIL=<email> or --owner=<email>.'
      );
      process.exitCode = 1;
      return;
    }

    const selectedTemplates = SEED_PROPERTIES.slice(0, targetCount);

    for (let i = 0; i < selectedTemplates.length; i += 1) {
      const template = selectedTemplates[i];
      const owner = approvedOwners[i % approvedOwners.length];

      try {
        const existing = await Property.findOne({ seedKey: template.seedKey }).select('_id');
        if (existing) {
          summary.skipped += 1;
          continue;
        }

        // Upload genuine seed images to Cloudinary under pg-finder/properties
        const uploadedImages = await Promise.all(
          template.imageKeys.map((key) =>
            uploadImageBuffer(assetBuffers[key], { folder: CLOUDINARY_FOLDERS.PROPERTIES })
          )
        );

        const roomPricing = template.roomPricing.map((rp) => ({
          roomType: rp.roomType,
          rent: rp.rent,
          totalBeds: rp.totalBeds,
          occupiedBeds: rp.occupiedBeds,
          availableBeds: rp.totalBeds - rp.occupiedBeds,
        }));

        try {
          await Property.create({
            owner: owner._id,
            name: template.name,
            description: template.description,
            propertyType: template.propertyType,
            address: template.address,
            city: template.city,
            locality: template.locality,
            nearbyLandmarks: template.nearbyLandmarks,
            latitude: template.latitude,
            longitude: template.longitude,
            monthlyRent: template.monthlyRent,
            securityDeposit: template.securityDeposit,
            additionalCharges: template.additionalCharges,
            roomTypes: template.roomTypes,
            roomPricing,
            amenities: template.amenities,
            rules: template.rules,
            genderPreference: template.genderPreference,
            foodAvailability: template.foodAvailability,
            foodDetails: template.foodDetails,
            contactDetails: {
              phone: owner.phone || '+91 9876543210',
              email: owner.email,
            },
            images: uploadedImages,
            listingStatus: 'active',
            isVerified: false,
            seedKey: template.seedKey,
          });

          summary.inserted += 1;
          summary.byCity[template.city] = (summary.byCity[template.city] || 0) + 1;
          console.log(`Inserted [${summary.inserted}/${targetCount}]: ${template.name} (${template.city})`);
        } catch (dbErr) {
          await deleteCloudinaryAssets(uploadedImages.map((img) => img.publicId));
          throw dbErr;
        }
      } catch (err) {
        summary.failed += 1;
        console.error(`Failed [${template.seedKey} - ${template.name}]: ${err.message}`);
      }
    }

    console.log('\nSeed summary:', JSON.stringify(summary, null, 2));
    if (summary.failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Property seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedProperties();
