import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Item } from '../models/Item';
import { Match } from '../models/Match';
import { Claim } from '../models/Claim';
import { Handover } from '../models/Handover';
import { Notification } from '../models/Notification';
import { AuditEvent } from '../models/AuditEvent';
import { UPLOAD_DIR } from '../middleware/upload';
import {
  generateImageEmbedding,
  generateTextEmbedding,
  combineEmbeddings,
} from '../services/aiService';
import { runMatchingAndNotificationAgents } from '../agents/workflow';

function ensureDemoSvg(filename: string, svgContent: string): string {
  const filePath = path.join(UPLOAD_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, svgContent, 'utf-8');
  }
  return `/uploads/${filename}`;
}

export async function seedDatabase(force = false): Promise<void> {
  const existingCount = await User.countDocuments();
  if (existingCount > 0 && !force) {
    return;
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Item.deleteMany({}),
      Match.deleteMany({}),
      Claim.deleteMany({}),
      Handover.deleteMany({}),
      Notification.deleteMany({}),
      AuditEvent.deleteMany({}),
    ]);
  }

  const [studentHash, adminHash] = await Promise.all([
    bcrypt.hash('student123', 10),
    bcrypt.hash('admin123', 10),
  ]);

  const student = await User.create({
    email: 'student@campus.edu',
    password_hash: studentHash,
    full_name: 'Alex Morgan',
    role: 'student',
  });

  const finder = await User.create({
    email: 'finder@campus.edu',
    password_hash: studentHash,
    full_name: 'Maya Lin',
    role: 'student',
  });

  const admin = await User.create({
    email: 'admin@campus.edu',
    password_hash: adminHash,
    full_name: 'Campus Security Admin',
    role: 'admin',
  });

  const lostBagImg = ensureDemoSvg(
    'demo-lost-backpack.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#EFF6FF"/>
      <rect x="125" y="60" width="150" height="190" rx="28" fill="#1E293B"/>
      <rect x="145" y="135" width="110" height="80" rx="14" fill="#334155"/>
      <path d="M160 60 C160 32, 240 32, 240 60" stroke="#0F172A" stroke-width="14" fill="none"/>
      <rect x="242" y="55" width="24" height="36" rx="4" fill="#DC2626"/>
      <text x="200" y="278" font-family="sans-serif" font-size="14" fill="#1E3A8A" text-anchor="middle">Lost Black Backpack (Red Tag)</text>
    </svg>`
  );

  const foundBagImg = ensureDemoSvg(
    'demo-found-backpack.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#FFFBEB"/>
      <rect x="125" y="60" width="150" height="190" rx="28" fill="#111827"/>
      <rect x="145" y="135" width="110" height="80" rx="14" fill="#1F2937"/>
      <path d="M160 60 C160 32, 240 32, 240 60" stroke="#0F172A" stroke-width="14" fill="none"/>
      <rect x="244" y="52" width="26" height="38" rx="4" fill="#EF4444"/>
      <text x="200" y="278" font-family="sans-serif" font-size="14" fill="#92400E" text-anchor="middle">Found Black Backpack (Visible Red Tag)</text>
    </svg>`
  );

  const bottleImg = ensureDemoSvg(
    'demo-bottle.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#F0F9FF"/>
      <rect x="165" y="75" width="70" height="165" rx="16" fill="#1D4ED8"/>
      <rect x="178" y="48" width="44" height="30" rx="6" fill="#0F172A"/>
      <text x="200" y="278" font-family="sans-serif" font-size="14" fill="#1E3A8A" text-anchor="middle">Blue Insulated Water Bottle</text>
    </svg>`
  );

  const now = Date.now();

  const seedItems = [
    {
      user_id: student._id,
      status: 'lost' as const,
      category: 'bags',
      title: 'Lost Black Backpack',
      description:
        'Black North Face nylon backpack lost near the Main Science Library. Has a bright red luggage tag on the top handle.',
      distinguishing_details: 'Red luggage tag with initials A.M. and a silver USB-C charger inside.',
      image_url: lostBagImg,
      location_name: 'Main Science Library - 2nd Floor',
      latitude: 37.4275,
      longitude: -122.1697,
      occurred_at: new Date(now - 18 * 60 * 60 * 1000),
      attributes: {
        colour: 'black',
        brand: 'north face',
        object_type: 'backpack',
        material: 'nylon',
        visible_marks: 'red luggage tag on top handle',
      },
    },
    {
      user_id: finder._id,
      status: 'found' as const,
      category: 'bags',
      title: 'Found Black Backpack with Red Tag',
      description:
        'Found a black North Face nylon backpack left under a study table at Main Science Library. Has a visible red tag on the top handle and a silver USB-C charger in the front pocket.',
      distinguishing_details: 'Red luggage tag with initials A.M. and a silver USB-C charger inside.',
      image_url: foundBagImg,
      location_name: 'Main Science Library Lobby',
      latitude: 37.4277,
      longitude: -122.1695,
      occurred_at: new Date(now - 6 * 60 * 60 * 1000),
      attributes: {
        colour: 'black',
        brand: 'north face',
        object_type: 'backpack',
        material: 'nylon',
        visible_marks: 'red luggage tag on top handle',
      },
    },
    {
      user_id: finder._id,
      status: 'found' as const,
      category: 'accessories',
      title: 'Blue Hydro Flask Water Bottle',
      description:
        'Found a blue insulated metal water bottle with a small mountain sticker near the Engineering Quad.',
      distinguishing_details: 'White mountain sticker on the lower side and minor dent on base.',
      image_url: bottleImg,
      location_name: 'Engineering Quad Bench',
      latitude: 37.4282,
      longitude: -122.1712,
      occurred_at: new Date(now - 12 * 60 * 60 * 1000),
      attributes: {
        colour: 'blue',
        brand: 'hydro flask',
        object_type: 'water bottle',
        material: 'metal',
        visible_marks: 'mountain sticker',
      },
    },
    {
      user_id: student._id,
      status: 'lost' as const,
      category: 'id_cards',
      title: 'Student Campus ID Card',
      description:
        'Lost my university student ID card in a clear plastic sleeve near the Student Union Cafe.',
      distinguishing_details: 'Clear sleeve with a gold star sticker on the back.',
      image_url: '',
      location_name: 'Student Union Cafe',
      latitude: 37.4265,
      longitude: -122.1705,
      occurred_at: new Date(now - 24 * 60 * 60 * 1000),
      attributes: {
        colour: 'white',
        brand: 'unknown',
        object_type: 'id card',
        material: 'plastic',
        visible_marks: 'clear sleeve with gold star sticker',
      },
    },
  ];

  const createdItems = [];
  for (const data of seedItems) {
    const textCorpus = `${data.title} ${data.description} ${data.category} ${data.location_name} ${Object.values(
      data.attributes
    ).join(' ')} ${data.distinguishing_details}`;
    const textEmbedding = generateTextEmbedding(textCorpus);
    const imageEmbedding = generateImageEmbedding(
      data.image_url,
      `${data.title} ${data.attributes.colour} ${data.attributes.object_type} ${data.attributes.visible_marks}`
    );
    const embedding = combineEmbeddings(imageEmbedding, textEmbedding);

    const item = await Item.create({
      ...data,
      image_embedding: imageEmbedding,
      text_embedding: textEmbedding,
      embedding,
      is_public: true,
    });
    createdItems.push(item);
  }

  // Run matching pipeline on the seeded lost backpack so matches are precomputed immediately
  await runMatchingAndNotificationAgents(createdItems[0]);

  await AuditEvent.create({
    actor_id: admin._id.toString(),
    actor_type: 'agent',
    action: 'seed_completed',
    entity_type: 'system',
    entity_id: 'seed',
    details: { items_seeded: createdItems.length },
  });

  console.log(`[Seed] Seeded ${createdItems.length} items and demo users.`);
}

// Allow running directly via `npm run seed`
if (require.main === module) {
  import('dotenv/config')
    .then(() => import('../config/db'))
    .then(async ({ connectDatabase, disconnectDatabase }) => {
      await connectDatabase();
      await seedDatabase(true);
      await disconnectDatabase();
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
