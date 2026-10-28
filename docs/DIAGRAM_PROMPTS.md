# HealthSync — Diagram & Mock App Prompt Pack
# Paste each prompt into Figma AI / Whimsical / draw.io / any diagram tool.

## 1. Use Case Diagram
> UML use case diagram for "HealthSync" mobile wellness app. Actor:
> User (also minor users). Use cases grouped: Authentication (register,
> login, logout, delete account), Tracking (record GPS walk/jog, pause/
> resume, save/discard, share activity), Goals (create daily/weekly goal,
> edit, pause/resume, delete, view progress), Insights (view
> recommendations, view progress charts, personal records, streak),
> Gamification (earn XP, level up, unlock achievements, claim/share
> badges, view leaderboard — opt-in only), Wellness (log meal via NLP,
> add hydration +250ml, view weather guidance, manage health records,
> export CSV). System boundary box: "HealthSync System".

## 2. ERD (Entity Relationship)
> ERD for MySQL health app. Tables: users (id, name, email, password,
> date_of_birth, height_cm, weight_kg, is_minor, leaderboard_opt_in,
> timestamps), personal_access_tokens, activities (id, user_id FK,
> activity_type, duration_seconds, distance_meters, avg_pace_sec_per_km,
> calories_est, started_at, ended_at, route_summary), goals (id,
> user_id FK, goal_type daily|weekly, target_minutes, status
> active|paused, dates), health_records (id, user_id FK, record_type,
> record_date, notes). Relationships: User 1—N activities, goals,
> health_records.

## 3. Context-Level DFD
> Context diagram: External entity "User" ↔ "HealthSync System"
> (single circle). Flows: credentials/profile, GPS activity, meal text,
> goal targets → system; system → recommendations, progress reports,
> achievements, exports. External entity "Open-Meteo API" → weather data.

## 4. Level-1 DFD
> DFD level 1 processes: P1 Authentication (Sanctum tokens), P2 Activity
> tracking (GPS capture → metrics → store), P3 Goal engine (progress
> from activities), P4 Recommendation engine (k-means + trend →
> explainable cards), P5 NLP meal parser (tokenize → classify → health
> record), P6 Gamification (XP/levels/streaks/achievements/leaderboard),
> P7 Wellness records (hydration, diet, CSV export). Data stores:
> users, activities, goals, health_records.

## 5. Sequence Diagram — Record Activity
> Sequence: User taps Walk → Mobile app requests location permission →
> foreground GPS watch starts → live metrics update (duration, distance,
> pace) → Finish pressed → POST /api/activities + Bearer token → Laravel
> validates + stores → response → celebration card (XP, streak, badges).

## 6. Sequence Diagram — Meal Log (NLP)
> Sequence: User enters "almusal itlog at kanin" → POST /api/diet/parse →
> MealParser (normalize → tokenize → stopwords → classify → extract) →
> returns meal_type/items/tags → preview chips → Save → POST
> /api/health-records (record_type=Diet check-in) → confirmed.

## 7. Screen Flow / UI Navigation Diagram
> Flowchart of screens: Login/Register → Home tab ↔ Record tab ↔
> Progress tab ↔ Achievements tab ↔ Profile tab. Home → meal-log,
> health-records, goal-form (hidden routes). Record → celebration
> overlay. Profile → edit profile modal, delete account modal.

## 8. Mock App Prompts (Figma — full design set)
> Mobile app mockup "HealthSync", teal gradient design, rounded cards,
> 390px frames:
> 1. Onboarding/login: logo, email+password fields, teal CTA button
> 2. Home: gradient hero (greeting, level pill, XP bar, streak flame,
>    sun/moon icon), Today summary 3-stat card, weather card with
>    verdict badge, hydration card with progress bar + "+250 ml",
>    activity list cards, goal progress rings, recommendation cards
> 3. Record: timer hero, metric tiles (distance/pace/time),
>    pause/resume/finish buttons, celebration overlay (confetti, XP
>    earned, new badges, "Share" button)
> 4. Progress: weekly bar chart, personal records row, goals list with
>    progress bars, leaderboard ranked list
> 5. Achievements: badge grid (unlocked color / locked grey), share
>    icon, red tab badge
> 6. Profile: profile details card, settings menu rows with icon chips
>    and chevrons (edit profile, health records, log a meal, logout,
>    delete), privacy card with leaderboard toggle
> 7. Meal log: text input, "Analyze with NLP" button, parsed result
>    chips (meal type icon, items, tags), save button
> Style guide: teal #0D9488 primary, soft rounded 16-20px cards,
> Material icons, light+dark variants.
