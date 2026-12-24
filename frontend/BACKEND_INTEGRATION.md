# WIN Hub — Spring Boot Backend Integration Guide

The frontend is configured to connect **exclusively** to your Spring Boot (Java) REST API via `src/services/apiClient.ts`. All mock data, `VITE_USE_MOCK`, quick demo login buttons, and `localStorage` mock database persistence have been removed.

## Environment Variables

Configure in `.env` (see `.env.example`):

```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

## Authentication & HTTP Client Behavior (`apiClient.ts`)

- Stores **only** the JWT access token in `localStorage` under `winhub_jwt_token`.
- Hydrates the active user profile on page load and in `refreshUser()` via `GET /auth/me`.
- Attaches `Authorization: Bearer <JWT>` automatically to outgoing requests.
- Handles `204 No Content` and empty response bodies safely.
- On `401 Unauthorized`: clears the JWT and redirects to `/auth?redirect=<current-path>`.
- On `403 Forbidden`: preserves the session and throws a structured `ApiErrorPayload`.
- Expects standard Spring Boot error JSON payloads:

```json
{
  "timestamp": "2026-12-24T12:00:00Z",
  "status": 409,
  "error": "Conflict",
  "message": "Selected slot is already booked",
  "path": "/api/v1/bookings"
}
```

## Required Production Setup

### 1. HTTPS for Live QR Camera Scanner
The reception QR scanner (`RealQrScanner`) uses `html5-qrcode` / `navigator.mediaDevices.getUserMedia`. Modern browsers **block camera access on plain HTTP** except on `localhost`. Deploy the frontend behind HTTPS in staging and production (QR image upload and manual booking lookup work regardless).

### 2. CORS Configuration in Spring Boot
Configure Spring Boot to allow your frontend domain(s) and the `Authorization` header:

```java
@Configuration
public class CorsConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("https://your-frontend-domain.com", "http://localhost:3000")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("Authorization", "Content-Type", "Accept")
                .allowCredentials(true);
    }
}
```

## REST Endpoints Contract

| Service | Method & Path | Notes |
| --- | --- | --- |
| Auth | `POST /auth/login` | `{ identifier, password }` → `{ token, user }` |
| Auth | `POST /auth/register` | `{ fullName, email, phone, affiliation, password }` → `{ token, user }` |
| Auth | `GET /auth/me` | Returns current authenticated `UserProfile` |
| Auth | `POST /auth/logout` | Optional server-side revocation (`204 No Content`) |
| Auth | `PATCH /users/{userId}` | Profile patch → updated `UserProfile` |
| Spaces | `GET /spaces` | Returns `SpaceResource[]` |
| Spaces | `GET /spaces/{resourceId}` | Returns `SpaceResource` |
| Bookings | `GET /bookings/availability?spaceType=&date=YYYY-MM-DD` | `{ spaceType, bookingDate, bookedHours: number[] }` |
| Bookings | `GET /bookings` | Returns `BookingRecord[]` (`STAFF`/`ADMIN`) |
| Bookings | `GET /users/{userId}/bookings` | Returns `BookingRecord[]` |
| Bookings | `POST /bookings` | Creates booking → `{ booking: BookingRecord }` |
| Bookings | `PATCH /bookings/{bookingId}/status` | `{ status }` → `BookingRecord` |
| Bookings | `POST /bookings/{bookingId}/pay` | Completes payment → `BookingRecord` |
| Bookings | `POST /bookings/check-in` | `{ query }` (QR token / bookingRef / phone) → `BookingRecord` |
| Bookings | `POST /bookings/{bookingId}/rating` | `{ rating, comment }` → `BookingRecord` |
| Subscriptions | `GET /subscriptions/plans` | Returns `SubscriptionPlan[]` |
| Subscriptions | `PUT /users/{userId}/subscription` | `{ tier }` → updated `UserProfile` |
| Events | `GET /events` | Returns `CommunityEvent[]` |
| Events | `POST /events/{eventId}/register` | `{ userId }` → toggles seat registration |
| Events | `POST /events` | `ADMIN` only → creates event |
| Events | `PATCH /events/{eventId}` | `ADMIN` only → updates event |
| Events | `DELETE /events/{eventId}` | `ADMIN` only (`204 No Content`) |
| Inventory | `GET /inventory` | `{ items: InventoryItem[], supplierOrdersCount: number }` |
| Inventory | `PATCH /inventory/{itemId}/adjust` | `{ delta }` → `InventoryItem` |
| Inventory | `POST /inventory/{itemId}/alert` | `{ item: InventoryItem, supplierOrdersCount: number }` |
| Admin | `GET /admin/analytics` | `AdminAnalyticsSnapshot` including `peakOccupancy` & `monthlyRevenueSeries` |
| Notifications | `GET /notifications` | Returns `NotificationItem[]` |
| Notifications | `PATCH /notifications/{id}/read` | Marks single notification read |
| Notifications | `POST /notifications/read-all` | Marks all notifications read (`204 No Content`) |
| Contact | `POST /inquiries` | `{ name, phone, serviceType, message }` (`201`/`204`) |
