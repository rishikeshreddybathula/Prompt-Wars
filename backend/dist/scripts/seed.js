"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedDatabase = seedDatabase;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const User_1 = require("../models/User");
const Item_1 = require("../models/Item");
const Match_1 = require("../models/Match");
const Claim_1 = require("../models/Claim");
const Handover_1 = require("../models/Handover");
const Notification_1 = require("../models/Notification");
const AuditEvent_1 = require("../models/AuditEvent");
const upload_1 = require("../middleware/upload");
const aiService_1 = require("../services/aiService");
const workflow_1 = require("../agents/workflow");
function ensureDemoSvg(filename, svgContent) {
    const filePath = path_1.default.join(upload_1.UPLOAD_DIR, filename);
    if (!fs_1.default.existsSync(filePath)) {
        fs_1.default.writeFileSync(filePath, svgContent, 'utf-8');
    }
    return `/uploads/${filename}`;
}
async function seedDatabase(force = false) {
    const existingCount = await User_1.User.countDocuments();
    if (existingCount > 0 && !force) {
        return;
    }
    if (force) {
        await Promise.all([
            User_1.User.deleteMany({}),
            Item_1.Item.deleteMany({}),
            Match_1.Match.deleteMany({}),
            Claim_1.Claim.deleteMany({}),
            Handover_1.Handover.deleteMany({}),
            Notification_1.Notification.deleteMany({}),
            AuditEvent_1.AuditEvent.deleteMany({}),
        ]);
    }
    const [studentHash, adminHash] = await Promise.all([
        bcryptjs_1.default.hash('student123', 10),
        bcryptjs_1.default.hash('admin123', 10),
    ]);
    const student = await User_1.User.create({
        email: 'student@campus.edu',
        password_hash: studentHash,
        full_name: 'Alex Morgan',
        role: 'student',
    });
    const finder = await User_1.User.create({
        email: 'finder@campus.edu',
        password_hash: studentHash,
        full_name: 'Maya Lin',
        role: 'student',
    });
    const admin = await User_1.User.create({
        email: 'admin@campus.edu',
        password_hash: adminHash,
        full_name: 'Campus Security Admin',
        role: 'admin',
    });
    const lostBagImg = ensureDemoSvg('demo-lost-backpack.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#EFF6FF"/>
      <rect x="125" y="60" width="150" height="190" rx="28" fill="#1E293B"/>
      <rect x="145" y="135" width="110" height="80" rx="14" fill="#334155"/>
      <path d="M160 60 C160 32, 240 32, 240 60" stroke="#0F172A" stroke-width="14" fill="none"/>
      <rect x="242" y="55" width="24" height="36" rx="4" fill="#DC2626"/>
      <text x="200" y="278" font-family="sans-serif" font-size="14" fill="#1E3A8A" text-anchor="middle">Lost Black Backpack (Red Tag)</text>
    </svg>`);
    const foundBagImg = ensureDemoSvg('demo-found-backpack.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#FFFBEB"/>
      <rect x="125" y="60" width="150" height="190" rx="28" fill="#111827"/>
      <rect x="145" y="135" width="110" height="80" rx="14" fill="#1F2937"/>
      <path d="M160 60 C160 32, 240 32, 240 60" stroke="#0F172A" stroke-width="14" fill="none"/>
      <rect x="244" y="52" width="26" height="38" rx="4" fill="#EF4444"/>
      <text x="200" y="278" font-family="sans-serif" font-size="14" fill="#92400E" text-anchor="middle">Found Black Backpack (Visible Red Tag)</text>
    </svg>`);
    const bottleImg = ensureDemoSvg('demo-bottle.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#F0F9FF"/>
      <rect x="165" y="75" width="70" height="165" rx="16" fill="#1D4ED8"/>
      <rect x="178" y="48" width="44" height="30" rx="6" fill="#0F172A"/>
      <text x="200" y="278" font-family="sans-serif" font-size="14" fill="#1E3A8A" text-anchor="middle">Blue Insulated Water Bottle</text>
    </svg>`);
    const now = Date.now();
    const seedItems = [
        {
            user_id: student._id,
            status: 'lost',
            category: 'bags',
            title: 'Lost Black Backpack',
            description: 'Black North Face nylon backpack lost near the Main Science Library. Has a bright red luggage tag on the top handle.',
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
            status: 'found',
            category: 'bags',
            title: 'Found Black Backpack with Red Tag',
            description: 'Found a black North Face nylon backpack left under a study table at Main Science Library. Has a visible red tag on the top handle and a silver USB-C charger in the front pocket.',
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
            status: 'found',
            category: 'accessories',
            title: 'Blue Hydro Flask Water Bottle',
            description: 'Found a blue insulated metal water bottle with a small mountain sticker near the Engineering Quad.',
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
            status: 'lost',
            category: 'id_cards',
            title: 'Student Campus ID Card',
            description: 'Lost my university student ID card in a clear plastic sleeve near the Student Union Cafe.',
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
        const textCorpus = `${data.title} ${data.description} ${data.category} ${data.location_name} ${Object.values(data.attributes).join(' ')} ${data.distinguishing_details}`;
        const textEmbedding = (0, aiService_1.generateTextEmbedding)(textCorpus);
        const imageEmbedding = (0, aiService_1.generateImageEmbedding)(data.image_url, `${data.title} ${data.attributes.colour} ${data.attributes.object_type} ${data.attributes.visible_marks}`);
        const embedding = (0, aiService_1.combineEmbeddings)(imageEmbedding, textEmbedding);
        const item = await Item_1.Item.create({
            ...data,
            image_embedding: imageEmbedding,
            text_embedding: textEmbedding,
            embedding,
            is_public: true,
        });
        createdItems.push(item);
    }
    // Run matching pipeline on the seeded lost backpack so matches are precomputed immediately
    await (0, workflow_1.runMatchingAndNotificationAgents)(createdItems[0]);
    await AuditEvent_1.AuditEvent.create({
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
    Promise.resolve().then(() => __importStar(require('dotenv/config'))).then(() => Promise.resolve().then(() => __importStar(require('../config/db'))))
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
