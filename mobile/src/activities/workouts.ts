export type WorkoutStep = {
  name: string;
  instruction: string;
  seconds: number;
};

export type WorkoutRoutine = {
  id: string;
  title: string;
  level: 'Easy' | 'Moderate' | 'Hard';
  icon: string;
  restSeconds: number;
  steps: WorkoutStep[];
};

export const ROUTINES: WorkoutRoutine[] = [
  {
    icon: 'walk',
    id: 'starter-circuit',
    level: 'Easy',
    restSeconds: 15,
    title: 'Starter Circuit',
    steps: [
      {
        name: 'March in place',
        instruction: 'Lift your knees and swing your arms gently, like walking but staying in one spot.',
        seconds: 30,
      },
      {
        name: 'Arm circles',
        instruction: 'Extend your arms out and draw small circles forward, then backward.',
        seconds: 30,
      },
      {
        name: 'Step touches',
        instruction: 'Step side to side, tapping the opposite foot behind you. Keep it rhythmic.',
        seconds: 30,
      },
      {
        name: 'Standing stretches',
        instruction: 'Reach one arm overhead and lean to the opposite side. Switch sides halfway.',
        seconds: 30,
      },
    ],
  },
  {
    icon: 'arm-flex-outline',
    id: 'home-cardio',
    level: 'Moderate',
    restSeconds: 15,
    title: 'Home Cardio',
    steps: [
      {
        name: 'Jumping jacks',
        instruction: 'Jump your feet apart while raising your arms overhead, then back together.',
        seconds: 30,
      },
      {
        name: 'High knees',
        instruction: 'Run in place, lifting each knee toward your chest as high as comfortable.',
        seconds: 30,
      },
      {
        name: 'Squats',
        instruction: 'Feet shoulder-width apart. Sit back like a chair, chest up, knees behind toes.',
        seconds: 40,
      },
      {
        name: 'Butt kicks',
        instruction: 'Jog in place, kicking your heels up toward your glutes.',
        seconds: 30,
      },
      {
        name: 'Wall push-ups',
        instruction: 'Hands on a wall at shoulder height. Bend your elbows to bring chest toward the wall, push back.',
        seconds: 30,
      },
    ],
  },
  {
    icon: 'yoga',
    id: 'core-basics',
    level: 'Hard',
    restSeconds: 20,
    title: 'Core Basics',
    steps: [
      {
        name: 'Plank',
        instruction: 'Forearms and toes on the floor. Keep your body straight from head to heels.',
        seconds: 30,
      },
      {
        name: 'Crunches',
        instruction: 'Lie on your back, knees bent. Curl your shoulders off the floor gently — no neck pulling.',
        seconds: 30,
      },
      {
        name: 'Glute bridge',
        instruction: 'On your back, press through your heels to lift your hips. Squeeze at the top.',
        seconds: 40,
      },
      {
        name: 'Bird-dog',
        instruction: 'On all fours, extend one arm and the opposite leg. Hold, then switch sides.',
        seconds: 40,
      },
    ],
  },
];

export function routineTotalSeconds(routine: WorkoutRoutine): number {
  return routine.steps.reduce(
    (sum, step) => sum + step.seconds,
    routine.restSeconds * Math.max(0, routine.steps.length - 1),
  );
}
