# ReUnite AI - API Reference

Quick reference guide for using the ReUnite AI API.

## Base URL

```
http://localhost:5000
```

## Authentication

Most endpoints require authentication using JWT tokens.

### Headers

```
Authorization: Bearer <your-jwt-token>
Content-Type: application/json
```

---

## Quick Start Examples

### 1. Register & Login

```javascript
// Register
const response = await fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'secure-password',
    name: 'John Doe',
    role: 'owner' // or 'finder' or 'admin'
  })
});

const { token, user } = await response.json();
// Save token: localStorage.setItem('reunite_token', token);

// Login
const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'secure-password'
  })
});

const { token, user } = await loginResponse.json();
```

### 2. Create Lost Item Report

```javascript
const formData = new FormData();
formData.append('type', 'lost');
formData.append('category', 'electronics');
formData.append('description', 'Lost black iPhone 13 Pro with blue case');
formData.append('location', 'Central Park, near fountain');
formData.append('date', '2026-12-10');
formData.append('image', fileInput.files[0]); // File from <input type="file">

const response = await fetch('http://localhost:5000/api/items', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});

const { item } = await response.json();
console.log('Created item:', item);
```

### 3. Create Found Item Report

```javascript
const formData = new FormData();
formData.append('type', 'found');
formData.append('category', 'electronics');
formData.append('description', 'Found black iPhone with blue case');
formData.append('location', 'Central Park, near fountain');
formData.append('date', '2026-12-10');
formData.append('image', fileInput.files[0]);

const response = await fetch('http://localhost:5000/api/items', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});

const { item } = await response.json();
```

### 4. Search Items

```javascript
// Get all lost items
const response = await fetch('http://localhost:5000/api/items?type=lost', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { items, total, page, pages } = await response.json();

// Search with filters
const searchParams = new URLSearchParams({
  type: 'lost',
  category: 'electronics',
  page: '1',
  limit: '10'
});

const filteredResponse = await fetch(
  `http://localhost:5000/api/items?${searchParams}`,
  {
    headers: { 'Authorization': `Bearer ${token}` }
  }
);

const data = await filteredResponse.json();
```

### 5. Create Claim

```javascript
const formData = new FormData();
formData.append('itemId', 'item-id-here');
formData.append('description', 'This is my lost iPhone');
formData.append('proofDescription', 'I can provide the serial number and purchase receipt');
formData.append('images', proofImage1);
formData.append('images', proofImage2);

const response = await fetch('http://localhost:5000/api/claims', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});

const { claim } = await response.json();
```

### 6. View Matches

```javascript
// Get all matches
const response = await fetch('http://localhost:5000/api/matches', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { matches } = await response.json();

// View specific match
const matchResponse = await fetch(`http://localhost:5000/api/matches/${matchId}`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { match } = await matchResponse.json();
```

### 7. Create Handover

```javascript
const response = await fetch('http://localhost:5000/api/handovers', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    matchId: 'match-id-here',
    proposedDate: '2026-12-15T14:00:00Z',
    proposedLocation: 'Starbucks on 5th Avenue',
    notes: 'I will bring ID for verification'
  })
});

const { handover } = await response.json();
```

### 8. Get Notifications

```javascript
// Get all notifications
const response = await fetch('http://localhost:5000/api/notifications', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { notifications } = await response.json();

// Mark notification as read
await fetch(`http://localhost:5000/api/notifications/${notificationId}/read`, {
  method: 'PATCH',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Mark all as read
await fetch('http://localhost:5000/api/notifications/mark-all-read', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

---

## Using the Frontend API Services

For React/TypeScript projects, use the provided service layer:

```typescript
import { 
  authService, 
  itemsService, 
  claimsService,
  matchesService,
  handoversService,
  notificationsService,
  adminService
} from '@/api/services';

// All methods return typed promises
const { token, user } = await authService.login({ email, password });
const { items } = await itemsService.getAll({ type: 'lost' });
const { claim } = await claimsService.create({ itemId, description });
```

---

## Common Response Formats

### Success Response

```json
{
  "item": {
    "_id": "abc123",
    "type": "lost",
    "category": "electronics",
    "description": "Lost iPhone",
    "status": "active",
    "createdAt": "2026-12-10T10:00:00Z"
  }
}
```

### Error Response

```json
{
  "error": "Invalid credentials",
  "message": "Email or password is incorrect",
  "statusCode": 401
}
```

### Paginated Response

```json
{
  "items": [...],
  "total": 50,
  "page": 1,
  "pages": 5,
  "limit": 10
}
```

---

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing or invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (duplicate resource)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

---

## Rate Limits

- General endpoints: 100 requests per 15 minutes
- Auth endpoints: 10 requests per 15 minutes
- File upload endpoints: 20 requests per 15 minutes

---

## File Upload Guidelines

### Accepted File Types

- Images: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- Maximum file size: 5MB (configurable in `.env`)

### Upload Format

Always use `FormData` for file uploads:

```javascript
const formData = new FormData();
formData.append('image', fileObject);
formData.append('otherField', 'value');

fetch('/api/items', {
  method: 'POST',
  body: formData // Don't set Content-Type header manually
});
```

---

## Environment Variables Reference

### Backend (.env)

```env
# Server
PORT=5000
FRONTEND_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/dbname
USE_IN_MEMORY_DB=false

# Security
JWT_SECRET=your-secret-key

# Firebase Admin
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_STORAGE_BUCKET=your-bucket-name

# AI
GEMINI_API_KEY=your-gemini-api-key

# File Upload
MATCH_CONFIDENCE_THRESHOLD=0.62
MAX_UPLOAD_SIZE_MB=5
```

### Frontend (.env)

```env
# API
VITE_API_URL=http://localhost:5000

# Firebase Client
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

---

## Testing with curl

### Register User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User",
    "role": "owner"
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Get Items

```bash
curl -X GET "http://localhost:5000/api/items?type=lost" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Create Item with Image

```bash
curl -X POST http://localhost:5000/api/items \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -F "type=lost" \
  -F "category=electronics" \
  -F "description=Lost iPhone" \
  -F "location=Central Park" \
  -F "date=2026-12-10" \
  -F "image=@/path/to/image.jpg"
```

---

## Best Practices

1. **Always store JWT tokens securely** (localStorage or secure cookies)
2. **Handle token expiration** - Refresh or redirect to login
3. **Validate data on client side** before sending requests
4. **Use TypeScript types** for better type safety
5. **Implement proper error handling** for all API calls
6. **Show loading states** during API requests
7. **Implement retry logic** for failed requests
8. **Use debouncing** for search inputs
9. **Cache responses** when appropriate
10. **Test with different network conditions**

---

## Example: Complete Item Creation Flow

```typescript
import { itemsService, ApiRequestError } from '@/api';
import { useState } from 'react';

function CreateItemForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    setError(null);

    try {
      const { item } = await itemsService.create({
        type: formData.get('type') as 'lost' | 'found',
        category: formData.get('category') as string,
        description: formData.get('description') as string,
        location: formData.get('location') as string,
        date: formData.get('date') as string,
        image: formData.get('image') as File | undefined
      });

      console.log('Item created:', item);
      // Show success message
      // Redirect to item details page

    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
        
        if (err.statusCode === 401) {
          // Redirect to login
        } else if (err.statusCode === 413) {
          setError('File is too large. Maximum size is 5MB');
        }
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    // Your form JSX here
  );
}
```

---

For more details, see the [Complete Setup Guide](./SETUP_GUIDE.md).
