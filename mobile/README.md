# HealthSync mobile

1. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the API host reachable by your phone.
2. Start Laravel from `backend/` with `php artisan serve --host=0.0.0.0 --port=8000`.
3. From `mobile/`, run `npx expo start`.
4. Scan the QR code with Expo Go.
