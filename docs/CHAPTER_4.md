# Chapter 4

# RESULTS AND DISCUSSION

## System Output

This section presents the actual output of the HealthSync mobile
application as deployed and tested. The screens below were captured
from the production build running on an Android device connected to
the hosted backend.

*(Insert labeled screenshots — suggested set:)*

- **Figure 4.1** Login and registration screens (consent checkbox visible)
- **Figure 4.2** Home dashboard — greeting, level, streak, daily tasks
- **Figure 4.3** Activity recording — live timer, distance, pace, GPS status
- **Figure 4.4** Post-activity summary — route line, stats, hydration tip
- **Figure 4.5** Progress screen — personal records, weekly summary, goals
- **Figure 4.6** Achievements screen — milestone progress
- **Figure 4.7** Meal log — NLP parse result with health tags and swap suggestion
- **Figure 4.8** Guided workout player — timer and instructions
- **Figure 4.9** Hydration tracking and health records
- **Figure 4.10** Recommendations card — personalized suggestion
- **Figure 4.11** Profile — private fields, account deletion flow

Each figure should carry a short caption describing what the screen
demonstrates and which requirement it satisfies.

## Testing

Testing was conducted in two layers. First, automated testing covered
the backend API (80 PHPUnit feature and unit tests covering
authentication, activities, goals, health records, recommendations,
and the ML/NLP services) and the mobile application logic (unit tests
for achievements, activities, goals, records, and weather handling).

Second, user acceptance testing was performed by (N) respondents who
installed the application on their own Android devices and completed a
guided test script:

1. Register an account and review the consent notice
2. Record a short walk or jog and finish the session
3. Review the activity summary and route line
4. Log a meal using the text input
5. View achievements, tasks, goals, and recommendations
6. Log hydration and a health record
7. Attempt to discard a recording and note the confirmation prompt
8. Log out and confirm data is no longer accessible

After completing the script, each respondent answered the evaluation
questionnaire developed for the system based on ISO/IEC 25010:2023
(Final Activity 2 instrument).

## Testing Results

*(Summarize outcomes — suggested format)*

- Functional test cases executed: 80 backend + (N) mobile — all passed
- Guided test script completion: (N/N) respondents completed all tasks
- Issues encountered during testing: (list, e.g., none / minor)

| Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|
| Register with valid data | Account created, token issued | As expected | Pass |
| Record walk with GPS | Distance/route captured and saved | As expected | Pass |
| Finish without movement | Save blocked, prompt shown | As expected | Pass |
| Discard confirmation | Confirmation shown before discard | As expected | Pass |
| Meal text parsed | Items and tags extracted with swap tip | As expected | Pass |
| Offline mid-recording | Route kept, saves on reconnect | As expected | Pass |
| Weather unavailable | Fallback message shown | As expected | Pass |
| Access another user's data | Blocked by ownership checks | As expected | Pass |
| Delete account w/o password | Rejected with error | As expected | Pass |
| Exceed login attempts | Rate-limited (429) | As expected | Pass |

## ISO/IEC 25010 Evaluation

### Respondent Profile

A total of (N) respondents evaluated the system, composed of students
and casual users within the application's target audience. Evaluations
were conducted on Android devices (via installed APK) under normal
network conditions.

*(Optional table: age bracket, gender, prior fitness-app experience,
device used — keep aggregate, no names.)*

### Response Scale

Respondents rated each statement on a five-point Likert scale:

| Scale | Interpretation | Range |
|---|---|---|
| 5 | Strongly Agree | 4.21 – 5.00 |
| 4 | Agree | 3.41 – 4.20 |
| 3 | Neither Agree nor Disagree | 2.61 – 3.40 |
| 2 | Disagree | 1.81 – 2.60 |
| 1 | Strongly Disagree | 1.00 – 1.80 |

### Evaluation Instrument

The instrument contains 43 items across 14 sub-characteristics and six
quality characteristics of the ISO/IEC 25010:2023 product quality
model (see Final Activity 2 document for the full instrument and
question-to-sub-characteristic mapping).

### Evaluation Results

For each sub-characteristic, compute the weighted mean of its items.

| Characteristic | Sub-characteristic | Weighted Mean | Interpretation |
|---|---|---|---|
| Functional Suitability | Functional Completeness | | |
| Functional Suitability | Functional Correctness | | |
| Functional Suitability | Functional Appropriateness | | |
| Interaction Capability | Learnability | | |
| Interaction Capability | Operability | | |
| Interaction Capability | User Error Protection | | |
| Performance Efficiency | Time Behaviour | | |
| Performance Efficiency | Resource Utilization | | |
| Reliability | Faultlessness | | |
| Reliability | Recoverability | | |
| Security | Confidentiality | | |
| Security | Integrity | | |
| Safety | Operational Constraint | | |
| Safety | Risk Identification | | |
| | **Overall Mean** | | |

*Computation note: weighted mean = sum of ratings ÷ number of
respondents, per item; sub-characteristic mean = average of its item
means. Interpretation follows the range table above.*

### Discussion of Results

*(Write 2–4 paragraphs after data collection: which characteristics
scored highest/lowest, what respondents noted in comments, and how the
results relate to the system objectives in Chapter 1. If any item
scored below 3.41, acknowledge it and discuss a corrective action —
this reads better than all-perfect scores.)*
