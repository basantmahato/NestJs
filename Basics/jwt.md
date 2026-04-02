# JWT Authentication Flow

This document explains the JWT (JSON Web Token) authentication implementation in this NestJS application.

## Overview

The application uses JWT-based authentication with Passport.js to protect API routes. The flow consists of:

1. **User Registration** - Create a new user account
2. **User Login** - Authenticate and receive a JWT token
3. **Protected Routes** - Access secured endpoints using the JWT token

---

## Architecture Flow

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Client        │     │   AuthService   │     │   JWT Module    │
│                 │     │                 │     │                 │
│  POST /login    │────▶│  validate user  │────▶│  sign payload   │
│  (email/pass)   │     │                 │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                           │
                                                           ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Controller    │◄────│    JwtGuard     │◄────│  Bearer Token │
│   (protected)   │     │   (validate)    │     │   in Header   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

---

## Components

### 1. AuthModule (`src/auth/auth.module.ts`)

The central configuration module that wires everything together:

- **MongooseModule** - Provides User model for database operations
- **JwtModule** - Configured with secret and 7-day token expiration
- **Providers** - Registers `AuthService` and `JwtStrategy`
- **Controllers** - Exposes `AuthController` routes

```typescript
JwtModule.register({
  secret: process.env.JWT_SECRET || 'defaultSecret',
  signOptions: { expiresIn: '7d' },
})
```

---

### 2. AuthService (`src/auth/auth.service.ts`)

Handles authentication business logic:

#### Token Generation (login)
```typescript
async login(loginAuthDto: LoginAuthDto) {
  // 1. Validate user credentials against database
  const user = await this.userModel.findOne({ email: loginAuthDto.email });
  
  if (!user || user.password !== loginAuthDto.password) {
    throw new UnauthorizedException('Invalid credentials');
  }
  
  // 2. Create JWT payload
  const payload = { sub: user._id, email: user.email };
  
  // 3. Sign and return token
  return {
    access_token: this.jwtService.sign(payload),
    user: { id: user._id, name: user.name, email: user.email },
  };
}
```

**Payload structure:**
- `sub` (subject) - User ID from MongoDB
- `email` - User's email address

---

### 3. JwtStrategy (`src/auth/jwt.strategy.ts`)

Passport strategy for validating incoming JWT tokens:

```typescript
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'defaultSecret',
    });
  }

  async validate(payload: any) {
    // This runs after JWT is verified
    // Returns data attached to request.user
    return { userId: payload.sub, email: payload.email };
  }
}
```

**How it works:**
1. Extracts JWT from `Authorization: Bearer <token>` header
2. Verifies token signature against secret
3. Checks if token is expired (`ignoreExpiration: false`)
4. Calls `validate()` with decoded payload
5. Attaches return value to `request.user`

---

### 4. JwtAuthGuard (`src/auth/jwt-auth.guard.ts`)

The guard that protects routes:

```typescript
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

This simple class extends Passport's `AuthGuard` and uses the 'jwt' strategy automatically.

---

### 5. AuthController (`src/auth/auth.controller.ts`)

Defines public and protected routes:

| Method | Route | Guard | Description |
|--------|-------|-------|-------------|
| POST | `/auth/register` | None | Create new user |
| POST | `/auth/login` | None | Authenticate, get JWT |
| GET | `/auth` | JwtAuthGuard | List all users |
| GET | `/auth/:id` | JwtAuthGuard | Get specific user |
| PATCH | `/auth/:id` | JwtAuthGuard | Update user |
| DELETE | `/auth/:id` | JwtAuthGuard | Delete user |

**Applying the guard:**
```typescript
@UseGuards(JwtAuthGuard)
@Get()
findAll() {
  return this.authService.findAll();
}
```

---

## Request Flow

### Step 1: Login (No Authentication Required)

```bash
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "name": "John Doe",
    "email": "user@example.com"
  }
}
```

---

### Step 2: Access Protected Route

```bash
GET /auth
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

**Guard Execution Flow:**

1. Request arrives with `Authorization` header
2. `@UseGuards(JwtAuthGuard)` triggers
3. `JwtAuthGuard` → `AuthGuard('jwt')` → `JwtStrategy`
4. `JwtStrategy.extract()` pulls token from header
5. Token verified with `JWT_SECRET`
6. `JwtStrategy.validate(payload)` called
7. `request.user` = `{ userId, email }`
8. Route handler executes

**Error Cases:**
- No header → `401 Unauthorized`
- Invalid token → `401 Unauthorized`
- Expired token → `401 Unauthorized`

---

## Environment Configuration

Create a `.env` file:

```env
JWT_SECRET=your-super-secret-key-change-in-production
```

**Note:** If `JWT_SECRET` is not set, it defaults to `'defaultSecret'` (not recommended for production).

---

## Usage Examples

### Protecting a Controller

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './auth/jwt-auth.guard';

@Controller('api')
export class ApiController {
  
  @UseGuards(JwtAuthGuard)
  @Get('data')
  getData(@Req() req) {
    // Access authenticated user
    console.log(req.user); // { userId: '...', email: '...' }
    return { data: 'secret data' };
  }
}
```

### Protecting Entire Controller

```typescript
@UseGuards(JwtAuthGuard)
@Controller('api')
export class ApiController {
  // All routes now require JWT
}
```

---

## File Structure

```
src/
├── auth/
│   ├── auth.module.ts          # Module configuration
│   ├── auth.controller.ts      # Route definitions
│   ├── auth.service.ts         # Business logic
│   ├── jwt.strategy.ts         # Passport JWT strategy
│   ├── jwt-auth.guard.ts       # Auth guard
│   └── dto/
│       ├── create-auth.dto.ts
│       ├── login-auth.dto.ts
│       └── update-auth.dto.ts
└── db/
    └── schema/
        └── users.schema.ts     # User model
```

---

## Key Takeaways

1. **Token Generation** happens in `AuthService.login()`
2. **Token Validation** happens in `JwtStrategy`
3. **Route Protection** happens via `@UseGuards(JwtAuthGuard)`
4. **User Data** is available in `request.user` after authentication
5. **Public Routes** simply omit the `@UseGuards()` decorator
