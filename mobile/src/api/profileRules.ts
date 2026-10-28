export const profileRules = {
  minAge: 5,
  maxAge: 120,
  heightCm: {
    min: 50,
    max: 250,
  },
  weightKg: {
    min: 10,
    max: 300,
  },
} as const;
