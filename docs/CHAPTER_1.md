# Chapter 1

## INTRODUCTION

### Project Context

Health problems linked to physical inactivity continue to grow worldwide. According to the World Health Organization (2020), around one in four adults globally does not meet the recommended 150 minutes of moderate physical activity per week, and insufficient activity is associated with roughly five million preventable deaths annually. In the Philippines, the situation is similar; reports from the Department of Health have repeatedly flagged sedentary lifestyles as a contributing factor to the country's rising cases of obesity, diabetes, and cardiovascular disease (Department of Health, 2021). Simply put, many people know they should move more but struggle to build the habit.

At the same time, smartphones have become a natural tool for health intervention. Mobile health (mHealth) applications can track physical activity, deliver reminders, and provide guidance at almost no cost to the user. Lee et al. (2019) noted in their review of fitness applications that accessibility is the technology's biggest strength — the phone is always within reach, so the barrier to recording an activity is low. However, the same body of research repeatedly points out a persistent weakness: engagement drops quickly. Studies on app usage patterns have found that a large share of users abandon health and fitness apps within the first few weeks because the experience feels like extra work rather than something enjoyable (Krebs & Duncan, 2015).

Gamification is one of the most studied answers to this engagement problem. Hamari, Koivisto and Sarsa (2014) reviewed 24 empirical studies on gamification and concluded that game elements such as points, badges, and challenges generally produce positive motivational effects, particularly in contexts where long-term behavior change is the goal. Commercial platforms provide a clear example. Strava, a leading fitness application, retains its user base largely through achievements, personal records, streaks, and social sharing — features that turn solitary exercise into something closer to a game (Strava, 2023). In contrast, most locally available health-monitoring applications still behave like digital logbooks: they ask users to manually encode every detail, which is exactly the kind of friction that research links to early abandonment.

Another issue is fit. Popular diet and nutrition applications assume Western food vocabulary and structured input — users search for "grilled chicken breast" in a database and log servings. This model works poorly for Filipino users who describe meals in Taglish and eat dishes that rarely appear in Western food databases. Natural language processing (NLP) offers a practical middle ground: even a rule-based parser can extract meal type, food items, and simple health tags from a free-text description such as "almusal itlog at kanin" without forcing the user into forms.

Personalization is the third gap. Most student-grade health applications show the same static tips to everyone. Machine learning (ML) makes it possible to tailor recommendations to actual behavior; even simple methods like k-means clustering can group a user's activity patterns and select advice that matches their real habits rather than a generic script (Arthur & Vassilvitskii, 2007).

This project, HealthSync, brings these ideas together into a gamified mobile health and wellness application. It automatically records walks and jogs using the phone's GPS so users do not have to encode data manually. It wraps the experience in a reward system — experience points, seven levels, thirteen activity-based achievements, streaks, and daily and weekly tasks whose difficulty scales with the user's level. It adds a guided workout library, an NLP-powered meal log that understands Taglish input, hydration tracking, weather-based outdoor guidance, and personalized recommendations generated from the user's own activity history. The result aims to feel less like a monitoring form and more like a game where the prize is the user's own health — an approach aligned with what gamification literature suggests actually keeps people engaged (Hamari & Koivisto, 2015).

### Objectives

**General Objective**

The general objective of this study is to design and develop HealthSync, a gamified mobile health and wellness application that automatically tracks physical activity and delivers personalized guidance, in order to encourage users to exercise more consistently than they would with a conventional health-monitoring app.

**Specific Objectives**

In support of the general objective, the study aimed to:

1. Implement automatic GPS-based tracking for walking and jogging, covering live metrics, pace computation, pause/resume/finish controls, route capture and rendering, and persistent activity history;

2. Design and implement a gamification system composed of XP, seven progressive levels, thirteen activity-based achievements, streak tracking, personal records, and daily and weekly tasks whose difficulty adapts to the user's level;

3. Provide a basic diet feature in which the user describes a meal in free text (Tagalog or English) and the system parses it into meal type, food items, and health tags through rule-based natural language processing;

4. Generate personalized recommendations from saved activities using lightweight machine learning methods, specifically k-means clustering and linear trend analysis;

5. Include supporting wellness features — personal goals, hydration tracking, health records, a guided workout library, and weather-based guidance — while keeping the interface coherent;

6. Deliver the system as a real native mobile application built on Expo React Native, backed by a Laravel REST API with token-based authentication and MySQL persistence, together with a React web dashboard.

### Scope and Limitations

The scope of this study covers the design, implementation, and initial testing of HealthSync as a mobile-first system. The application includes user registration and login with token-based authentication, private profile management, and account deletion. Activity recording supports walking and jogging with live metrics while the application is in the foreground. Gamification covers XP, levels, streaks, achievements, personal records, and level-scaled daily and weekly tasks. Wellness features include personal goals with daily and weekly targets, hydration tracking in cups, health records, CSV export of activity history, a guided workout library with per-exercise timers and rest intervals, weather lookup for outdoor guidance, and an NLP meal parser that stores diet check-ins as health records. On the backend, the system consists of a Laravel REST API with Sanctum token authentication backed by MySQL, and a React web dashboard for desktop access.

The study is bound by the following limitations. GPS tracking operates only while the application remains in the foreground, and location accuracy depends on the phone's hardware and the environment, so route capture is less reliable indoors. The meal parser is rule-based and limited to its known food vocabulary; it does not compute precise calorie or macronutrient values, and it is not intended as a clinical nutrition analyzer. Recommendations are generated only after the user has saved a few activities, since the clustering method needs actual data to personalize from. Consistent with guidance for consumer wellness applications, the system provides general wellness information only and does not offer medical advice, diagnosis, or clinical monitoring (U.S. FDA, 2019). Features considered but excluded from the current version include push notifications (which require a native development build outside the Expo Go sandbox used for testing), a social leaderboard, and an administrative web panel.

### Definition of Terms

For purposes of this study, the following terms are used as defined below:

- **Activity** — a recorded walk or jog session stored with its duration, distance, and optional GPS route points.
- **Achievement** — an unlockable milestone computed from the user's saved activities, such as the first jog or a total of ten kilometers.
- **CSV export** — a comma-separated text file of the user's activity history, generated for external use.
- **Gamification** — the use of game design elements (points, levels, badges, challenges) in a non-game context to motivate behavior (Deterding et al., 2011).
- **GPS** — Global Positioning System; the phone's location service used to compute distance and capture route coordinates.
- **Guided workout** — a preset exercise routine presented with per-exercise countdowns and rest periods.
- **K-means clustering** — an unsupervised machine learning method that groups similar activity records to personalize recommendations.
- **Level** — the user's rank (Starter, Walker, Mover, Strider, Pacer, Trailblazer, Champion) which also scales task difficulty.
- **NLP** — natural language processing; the pipeline of normalization, tokenization, and keyword classification applied to free-text meal descriptions.
- **Personal record** — the user's best single-activity values, such as longest distance or fastest pace.
- **Route** — the ordered set of GPS coordinates captured during an activity and drawn as a polyline map.
- **Streak** — the number of consecutive calendar days on which the user recorded at least one activity.
- **Task** — a small daily or weekly objective (e.g., move for 15 minutes) that awards bonus XP when completed.
- **XP (experience points)** — points earned from active minutes and completed tasks; accumulating XP raises the user's level.

---

## REFERENCES

- Arthur, D., & Vassilvitskii, S. (2007). K-means++: The advantages of careful seeding. *Proceedings of the 18th Annual ACM-SIAM Symposium on Discrete Algorithms*, 1027–1035.
- Department of Health. (2021). *National Objectives for Health, Philippines 2020–2025*. Manila: Department of Health.
- Deterding, S., Dixon, D., Khaled, R., & Nacke, L. (2011). From game design elements to gamefulness: Defining "gamification". *Proceedings of the 15th International Academic MindTrek Conference*, 9–15.
- Hamari, J., & Koivisto, J. (2015). "Working out for likes": An empirical study on social influence in exercise gamification. *Computers in Human Behavior, 50*, 333–347.
- Hamari, J., Koivisto, J., & Sarsa, H. (2014). Does gamification work? — A literature review of empirical studies on gamification. *47th Hawaii International Conference on System Sciences*, 3025–3034.
- Krebs, P., & Duncan, D. T. (2015). Health app use among US mobile phone owners: A national survey. *JMIR mHealth and uHealth, 3*(4), e101.
- Lee, E. E., Tate, D. F., Sonsino, J., & Rous, M. M. (2019). Accuracy and comprehensiveness of apps for diet, physical activity, and weight-related behaviors. *Translational Behavioral Medicine, 9*(1), 174–181.
- Strava, Inc. (2023). *Strava: Run, Ride, Hike* [Mobile application]. Retrieved from https://www.strava.com
- U.S. Food and Drug Administration. (2019). *General wellness: Policy for low risk devices — Guidance for industry and Food and Drug Administration staff.* Silver Spring, MD: FDA.
- World Health Organization. (2020). *WHO guidelines on physical activity and sedentary behaviour.* Geneva: World Health Organization.
