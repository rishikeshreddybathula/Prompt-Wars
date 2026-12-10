# ReUnite AI - Lost & Found Matching Platform

ReUnite AI is an intelligent lost and found platform that uses AI to match lost items with found items, helping people recover their belongings quickly and efficiently.

## 🚀 Features

- **Smart Matching Algorithm**: AI-powered matching between lost and found items
- **Image Recognition**: Upload photos for better item identification
- **Claim Management**: Secure claim process with verification
- **Real-time Notifications**: Get notified about potential matches
- **Handover Coordination**: Built-in system to facilitate item returns
- **Admin Dashboard**: Manage claims, users, and audit logs
- **Firebase Integration**: Cloud storage and authentication
- **MongoDB Atlas**: Scalable cloud database

## 📋 Prerequisites

- Node.js v18 or higher
- npm or yarn
- MongoDB Atlas account
- Firebase project (Google account)

## 🛠️ Tech Stack

### Backend
- **Node.js** with **TypeScript**
- **Express.js** - Web framework
- **MongoDB** with **Mongoose** - Database
- **Firebase Admin SDK** - Authentication & Storage
- **JWT** - Token-based authentication
- **Multer** - File upload handling
- **Helmet** - Security middleware
- **Rate Limiting** - API protection

### Frontend
- **React** with **TypeScript**
- **Vite** - Build tool
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **Firebase SDK** - Client-side Firebase integration

## 📦 Installation

### 1. Clone the Repository

```bash
cd hactone
```

### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Configure Environment Variables

#### Backend Configuration

Copy the example file and update with your credentials:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://your-connection-string
JWT_SECRET=your-secret-key
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="your-private-key"
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_STORAGE_BUCKET=your-bucket-name
```

#### Frontend Configuration

```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-auth-domain
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-storage-bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

## 🚀 Running the Application

### Start Backend Server

```bash
cd backend
npm run dev
```

Server will start at `http://localhost:5000`

### Start Frontend Development Server

```bash
cd frontend
npm run dev
```

Application will open at `http://localhost:5173`

## 📚 Documentation

- **[Complete Setup Guide](./SETUP_GUIDE.md)** - Detailed setup instructions for MongoDB and Firebase
- **[API Reference](./API_REFERENCE.md)** - Complete API documentation with examples
- **[Postman Collection](./docs/reunite-ai-postman-collection.json)** - Import for API testing

## 🔑 Key Features Explained

### Authentication System
- JWT-based authentication
- Role-based access control (owner, finder, admin)
- Secure password hashing with bcrypt

### Item Management
- Create lost/found item reports
- Upload images for items
- Search and filter items
- Track item status

### Smart Matching
- AI-powered matching algorithm
- Confidence scoring
- Automatic match notifications

### Claim Process
1. User views potential match
2. User submits claim with proof
3. Admin reviews claim
4. Handover coordination begins

### Handover System
- Propose meeting location and time
- Status tracking (proposed, accepted, completed)
- Verification code for secure handover

## 🗂️ Project Structure

```
hactone/
├── backend/
│   ├── src/
│   │   ├── agents/        # AI workflow agents
│   │   ├── config/        # Configuration files (DB, Firebase)
│   │   ├── middleware/    # Express middleware
│   │   ├── models/        # Mongoose models
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── utils/         # Utility functions
│   │   ├── app.ts         # Express app setup
│   │   └── server.ts      # Server entry point
│   ├── uploads/           # Uploaded files
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── api/           # API client & services
│   │   ├── components/    # React components
│   │   ├── config/        # Firebase config
│   │   ├── context/       # React context
│   │   ├── pages/         # Page components
│   │   ├── types/         # TypeScript types
│   │   ├── App.tsx        # Main app component
│   │   └── main.tsx       # Entry point
│   ├── package.json
│   └── .env
│
├── database/
│   └── init-indexes.js    # MongoDB indexes
│
├── docs/
│   └── reunite-ai-postman-collection.json
│
├── SETUP_GUIDE.md         # Detailed setup guide
├── API_REFERENCE.md       # API documentation
└── README.md              # This file
```

## 🔐 Security Features

- JWT authentication with secure token storage
- Password hashing using bcrypt
- Rate limiting to prevent abuse
- Helmet.js for HTTP security headers
- Input validation using Zod
- File upload restrictions
- CORS configuration
- Audit logging for sensitive operations

## 🌐 API Endpoints Overview

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Items
- `GET /api/items` - List all items
- `POST /api/items` - Create item
- `GET /api/items/:id` - Get item details
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Claims
- `POST /api/claims` - Submit claim
- `GET /api/claims/my/claims` - Get user's claims
- `PATCH /api/claims/:id/status` - Update claim status

### Matches
- `GET /api/matches` - View matches
- `POST /api/matches/trigger` - Trigger matching algorithm

### Handovers
- `POST /api/handovers` - Create handover
- `PATCH /api/handovers/:id/status` - Update status
- `POST /api/handovers/:id/complete` - Complete handover

### Admin
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/claims` - All claims
- `POST /api/admin/claims/:id/approve` - Approve claim
- `POST /api/admin/claims/:id/reject` - Reject claim

For complete API documentation, see [API_REFERENCE.md](./API_REFERENCE.md)

## 🧪 Testing

### Seed Database

```bash
cd backend
npm run seed
```

### Run Smoke Tests

```bash
cd backend
npm run test
```

### Manual Testing

Use the Postman collection in `docs/reunite-ai-postman-collection.json`

## 🚢 Deployment

### Backend Deployment Options
- Railway
- Render
- Heroku
- AWS EC2 / ECS
- Google Cloud Run

### Frontend Deployment Options
- Vercel (recommended for Vite)
- Netlify
- Firebase Hosting
- AWS S3 + CloudFront

### Pre-deployment Checklist
- [ ] Update environment variables for production
- [ ] Enable Firebase security rules
- [ ] Configure CORS for production domains
- [ ] Set up MongoDB Atlas IP whitelist
- [ ] Enable HTTPS
- [ ] Configure custom domain
- [ ] Set up monitoring and logging
- [ ] Test all API endpoints
- [ ] Optimize build for production

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 👥 Team

Built for Hackathon 2026

## 🆘 Support

Having issues? Check out:
- [Setup Guide](./SETUP_GUIDE.md) for configuration help
- [API Reference](./API_REFERENCE.md) for API documentation
- Review server logs for backend errors
- Check browser console for frontend errors

## 🔄 Current Status

✅ MongoDB Atlas Connected  
✅ Firebase Integration Added  
✅ Enhanced API Client  
✅ Comprehensive Documentation  
⏳ Firebase Configuration Pending (see SETUP_GUIDE.md)

## 📞 Contact

For questions or support, please open an issue in the repository.

---

**Made with ❤️ for reuniting people with their lost items**
