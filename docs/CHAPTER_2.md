# Chapter 2

## REQUIREMENTS SPECIFICATION

### Hardware and Software Requirements

The following hardware and software were used to develop, run, and test the system.

#### Hardware Requirements

| Component | Minimum Specification | Used in Development |
|---|---|---|
| Development machine | Intel Core i5 or equivalent, 8 GB RAM, 256 GB storage | Acer Nitro V15, Intel Core i5, 8 GB RAM, RTX-series GPU, Windows 11 |
| Test mobile device | Android 9 or later with GPS sensor | Oppo A9 (Snapdragon 665, Android) |
| Network | Wireless router for local API testing | Home Wi-Fi (phone and PC on the same network) |

A device with a working GPS receiver is required for the tracking features; a physical phone was used throughout development since GPS cannot be meaningfully tested on an emulator.

#### Software Requirements

| Software | Version | Purpose |
|---|---|---|
| PHP | 8.3 | Backend runtime |
| Laravel | 12.x | REST API framework |
| Laravel Sanctum | 4.x | Token-based API authentication |
| MySQL | 8.x (via Laragon) | Database server |
| Composer | 2.x | PHP dependency manager |
| Node.js / npm | 20.x | Mobile and web build tooling |
| Expo SDK | 54 | React Native framework (Expo Go for testing) |
| React | 18.x | Web dashboard frontend |
| Vite | 5.x | Frontend bundler |
| Git | 2.x | Version control |
| Laragon | 6.x | Local Apache/MySQL environment |
| Expo Go | latest | On-device testing application |

Third-party services are limited to Open-Meteo, a free weather API that requires no account or API key, keeping the system easy to reproduce by other developers.

### Functional Requirements

The system must perform the following functions:

**FR-1 Account management.** The system shall allow users to register, log in, and log out through email-and-password credentials using token-based authentication. It shall allow authenticated users to view and update their profile (name, height, weight, birthdate, and related private fields) and permanently delete their account together with their data.

**FR-2 Activity tracking.** The system shall record walking and jogging sessions using the phone's GPS while the app is in the foreground. It shall support start, pause, resume, finish, and discard controls, display live duration, distance, pace, GPS signal quality, and a live route polyline, and persist completed sessions to the server.

**FR-3 Activity history and statistics.** The system shall list all saved activities with date, type, duration, distance, and a route mini-map. It shall compute per-day and rolling seven-day summaries, personal records (longest distance, fastest pace, best streak), and allow the user to export the full history as a CSV file or share an activity summary through the native share sheet.

**FR-4 Wellness goals.** The system shall let users create, edit, pause, resume, and delete personal goals defined as daily or rolling seven-day active-minutes targets, and shall compute goal progress exclusively from saved activities.

**FR-5 Gamification.** The system shall award experience points for active minutes and completed tasks; maintain seven progressive levels; track current and longest streaks; unlock thirteen activity-based achievements with visible progress; present daily and weekly tasks whose targets scale with the user's level; and surface newly unlocked achievements through a badge on the navigation tab.

**FR-6 Diet logging.** The system shall accept a free-text meal description in Tagalog or English, parse it through rule-based NLP into meal type, food items, and health tags, present the parsed result for confirmation, and save it as a diet check-in health record.

**FR-7 Guided workouts.** The system shall provide a library of preset workout routines, guide the user through each exercise with a countdown timer and per-routine rest intervals, support pause/resume/skip/quit, and save completed workouts as activities.

**FR-8 Hydration tracking.** The system shall let users log water intake in one-cup increments against a daily eight-cup target that resets each calendar day.

**FR-9 Health records.** The system shall let users create, view, and delete health record entries (such as diet check-ins and custom notes) associated with their account.

**FR-10 Weather guidance.** The system shall display the current outdoor temperature, condition, and wind speed for the user's location to help them decide whether conditions suit walking or jogging.

**FR-11 Personalized recommendations.** The system shall generate recommendations from the user's saved activities using k-means clustering and linear trend analysis, and clearly indicate that they are general wellness guidance rather than medical advice.

**FR-12 Milestone sharing.** The system shall let users share achievement and activity summaries to other applications through the native share function.

### Non-Functional Requirements

The system must satisfy the following quality attributes, assessed under the ISO/IEC 25010 product quality model:

**NFR-1 Performance efficiency.** API responses shall be returned within a few seconds on a local network; GPS updates shall be sampled at roughly one-second intervals and filtered for accuracy before distance accumulation.

**NFR-2 Security.** Passwords shall be hashed; all private endpoints shall require a valid bearer token; each user's records shall be accessible only to that user; profile fields shall not be exposed to other users; and API requests shall be rate-limited.

**NFR-3 Usability.** The interface shall use consistent cards, readable type sizes, minimum touch targets, descriptive labels for screen readers, light and dark themes, and plain-language feedback for errors and empty states.

**NFR-4 Reliability.** The app shall handle GPS unavailability, permission denial, and API failures with clear user-facing messages rather than silent failure or crashes; water and task progress shall be computed deterministically from stored records so midnight resets behave correctly across timezones.

**NFR-5 Maintainability.** The codebase shall use typed languages throughout (PHP with declared types, TypeScript), a consistent component library, automated tests covering core logic (80 backend tests, 44 mobile unit tests), and a formatter (Laravel Pint, ESLint) to keep style uniform.

**NFR-6 Portability.** The mobile client shall run on Android via Expo Go without a development build; the web dashboard shall render responsively on modern desktop browsers; and the backend shall run on a standard PHP/MySQL stack.
