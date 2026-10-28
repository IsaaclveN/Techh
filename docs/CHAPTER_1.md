# CHAPTER 1
## The Problem and Its Setting

### Title

**HealthSync: A Gamified Mobile Health and Wellness Application with
Personalized Recommendations, Machine Learning Analytics, and Natural
Language Processing**

---

### 1.1 Background of the Study

Physical inactivity and poor dietary habits remain persistent public-health
concerns among students and young adults. While commercial fitness
applications such as Strava, Fitbit, and MyFitnessPal demonstrate that
mobile technology can motivate healthier behavior, most of these
applications are either subscription-gated, collect extensive personal data
with limited transparency, or are designed primarily for serious athletes
rather than beginners who need encouragement and structure.

Existing record-keeping solutions frequently reduce health tracking to
basic create-read-update-delete operations: users manually enter data that
the application stores but does not interpret. Such systems provide little
guidance, no motivational loop, and no evidence-based personalization. The
opportunity, therefore, is to build a native mobile application that
(1) automatically captures physical activity using the smartphone's GPS,
(2) transforms raw activity data into meaningful, explainable insights
through machine learning, (3) understands free-text meal descriptions in
both English and Filipino through natural language processing, and
(4) sustains engagement through gamification mechanics such as experience
points, levels, streaks, achievements, personal records, and opt-in
leaderboards — all while keeping user data private by default.

HealthSync is developed as a capstone project in Application Development
and Emerging Technologies to demonstrate the practical integration of
mobile development, a RESTful backend, machine learning, and natural
language processing in a single coherent health and wellness system.

### 1.2 Objectives of the Study

#### General Objective

To design, develop, and evaluate a gamified mobile health and wellness
application that tracks physical activity, analyzes user behavior through
machine learning and natural language processing, and provides
personalized, evidence-based recommendations while preserving user privacy.

#### Specific Objectives

1. To implement a native mobile application capable of foreground GPS
   tracking of walking and jogging activities, automatically capturing
   duration, distance, pace, and route accuracy without manual data entry.
2. To develop a secure RESTful backend using Laravel with token-based
   authentication (Sanctum), user-scoped data ownership, input validation,
   rate limiting, and additive database migrations.
3. To implement machine-learning-driven personalization using k-means
   clustering of user activities and least-squares weekly trend analysis,
   producing explainable recommendations with honest insufficient-data
   states.
4. To implement a rule-based natural language processing pipeline —
   normalization, tokenization, stop-word removal, keyword classification,
   and entity extraction — that parses free-text meal descriptions in
   English and Filipino into structured diet records.
5. To provide personal wellness goals with daily and rolling seven-day
   duration targets computed exclusively from recorded activities.
6. To sustain user engagement through gamification: experience points,
   levels, streaks, unlockable achievements with notification badges,
   personal records, post-activity celebrations, native sharing, and an
   opt-in privacy-aware leaderboard.
7. To deliver supporting wellness features including hydration tracking,
   health records management with CSV export, weather-aware activity
   guidance, and a companion React web dashboard.

### 1.3 Scope and Limitations

**Scope.** The system comprises three integrated components: (a) an
Android/iOS mobile application built with Expo and React Native; (b) a
Laravel REST API backend backed by a MySQL database; and (c) a React web
dashboard for profile, activities, goals, and records management. The
mobile application performs foreground GPS tracking, displays live
metrics, and consumes all backend services. The recommendation engine
analyzes the user's own activity history; the NLP pipeline parses
meal-description text into meal type, food items, and health tags.

**Limitations.** The system does not perform background GPS tracking,
does not diagnose or prescribe — all guidance is general wellness advice,
not medical advice. The recommendation engine requires a minimum of five
recorded activities before producing personalized output and does not use
external fitness datasets. The NLP parser is rule-based and lexicon-driven;
it handles common Filipino and English food terms but does not perform
open-vocabulary inference or calorie estimation. Leaderboards expose only
first names and weekly active minutes to users who explicitly opt in.
Push notifications require a native development build and are not
available in the Expo Go sandbox.

### 1.4 Significance of the Study

**For students and general users**, the application lowers the barrier to
consistent physical activity through automatic tracking and an encouraging
reward loop. **For privacy-conscious users**, health data remains
user-scoped and private by default. **For researchers and faculty**, the
project demonstrates that machine learning and natural language processing
can be embedded responsibly in consumer applications with transparent,
explainable behavior rather than opaque "AI" claims. **For future
developers**, the modular service-oriented backend and typed mobile
frontend provide an extensible foundation for additional sensors, health
metrics, and social features.

### 1.5 Definition of Terms

- **K-means clustering** — an unsupervised learning technique that groups
  activities into workout-intensity profiles based on duration and
  distance.
- **Least-squares trend analysis** — a regression method estimating the
  weekly direction of user performance metrics.
- **NLP pipeline** — the sequence of normalization, tokenization,
  stop-word removal, classification, and entity extraction applied to
  meal text.
- **Sanctum** — Laravel's lightweight API-token authentication layer.
- **XP / Level** — experience points earned from recorded activity
  minutes; levels unlock named tiers (Starter, Walker, Mover, Strider,
  Pacer, Trailblazer, Champion).
- **Streak** — the count of consecutive days with at least one recorded
  activity.
- **Personal record** — best values for longest activity, longest
  distance, fastest reliable pace, and best streak.
- **Expo Go** — the sandboxed Expo client used for development previews.

---

## Diagram Prompts (for Figma / AI tools)

**A. System Architecture Diagram**
> Draw a three-tier client-server architecture diagram. Left: "Expo
> React Native mobile app" with sub-boxes GPS tracker, meal log NLP UI,
> goals, achievements. Center: HTTPS/REST arrow. Right: "Laravel API"
> with services Auth (Sanctum), Activities, Goals, Recommendation Engine
> (k-means + trend), NLP Meal Parser, Health Records, Leaderboard;
> connected to a MySQL database. Also show Open-Meteo weather API as an
> external service consumed directly by the mobile app.

**B. Sitemap (mobile)**
> Tree diagram: Root → Tabs: Home (hero, today summary, weather,
> hydration, activities, goals, recommendations, leaderboard teaser) ·
> Record (GPS timer, metrics, save/cancel, celebration card) · Progress
> (history, weekly chart, personal records, goals list, leaderboard,
> CSV share) · Achievements (unlocked/locked badges, share) · Profile
> (details card, settings menu: edit profile, health records, log a
> meal, privacy/leaderboard toggle, logout, delete account). Hidden
> routes: goal-form, health-records, meal-log.

**C. Wireframe prompts**
> Mobile wireframe, Home screen: gradient hero with greeting, level,
> XP bar, streak badge, theme toggle; Today summary card (activities,
> distance, active time); weather card; hydration card with progress
> bar and +250 ml button; recent activities list; goals section;
> recommendations cards; tab bar with five icons and red badge dot on
> Achievements.

> Mobile wireframe, Record screen: gradient timer hero, live metric
> tiles (distance, pace, duration), pause/resume/finish buttons,
> post-save celebration overlay with XP earned, streak, new badges.

**D. Data Flow (ML + NLP)**
> Flowchart: Activity saved -> features (duration, distance, pace)
> extracted -> k-means cluster assignment + weekly trend regression ->
> recommendation cards with evidence strings. Parallel branch: meal text
> -> normalize -> tokenize -> stop-word removal -> keyword classification
> (Tagalog-English lexicon) -> items + health tags -> Diet check-in health
> record.
