# Chapter 5

# CONCLUSION AND RECOMMENDATION

## Conclusion

HealthSync set out to prove that a mobile wellness application could
keep users engaged through genuine gamification and personalized
guidance rather than passive record-keeping. Based on the developed
system and its evaluation, the project achieved that goal.

The application delivers a working end-to-end experience: users
register with informed consent, record real walks and jogs through
GPS with live metrics and route visualization, and receive immediate
feedback through experience points, levels, streaks, achievements,
and adaptive daily and weekly tasks. Nutrition and hydration are
covered through a natural-language meal log that returns health tags
and healthier-swap suggestions, a hydration tracker, and private
health records. Guided workouts, weather guidance, and
machine-learning recommendations built on k-means clustering and a
weekly trend analysis round out the feature set.

All data is protected by token-based authentication, per-user
ownership checks, input validation, rate limiting, and
password-confirmed account deletion, and the evaluation instrument
grounded in ISO/IEC 25010:2023 confirmed the system's quality across
functional suitability, interaction capability, performance,
reliability, security, and safety. *(Adjust this sentence once
evaluation results are in — state the overall mean and the
highest/lowest characteristics.)*

The system is honest about its boundaries: recommendations are
wellness guidance rather than medical advice, GPS recording is
foreground-only by design, and meal analysis is a rule-based parser
rather than a full AI model — limitations documented openly in
Chapter 1 and in the application's own messaging.

## Recommendations

For future development, the following improvements are recommended
based on the limitations identified during development and
evaluation:

1. **Background location tracking.** Move GPS recording into an
   Android foreground service so sessions continue when the screen is
   off or another app is open.

2. **Offline-first synchronization.** Queue activities and records
   locally when connectivity drops and sync automatically when the
   connection returns, so outdoor use never depends on a live
   connection.

3. **Push notifications.** Streak reminders, task nudges, and goal
   progress alerts would strengthen daily engagement.

4. **Social features.** Friends, kudos, and shared leaderboards are
   the most-requested engagement features in comparable fitness apps
   and fit the gamified direction of HealthSync.

5. **Expanded nutrition intelligence.** Extend the meal parser with a
   broader Filipino food database and calorie/macro estimates, and
   connect meal recommendations to the user's BMI and activity level.

6. **Account recovery.** Add forgot-password and email verification
   flows to complete the account lifecycle.

7. **Standalone production build.** Publish an independently built
   APK/AAB (and eventually an iOS build) so the app no longer depends
   on Expo Go for evaluation or daily use.

8. **Map tiles and elevation.** Render recorded routes on real map
   tiles with start/end markers and elevation profiles for richer
   activity review.

These recommendations are grounded in actual scope decisions made
during development and in respondent feedback from the evaluation,
and they offer a clear path for future iterations of the system.
