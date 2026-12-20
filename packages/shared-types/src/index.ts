export type RecordStatus = 'completed' | 'not_completed' | 'not_recorded';

export type LifeOsModuleId =
  | 'sleep'
  | 'morning-workout'
  | 'career'
  | 'startup'
  | 'habits'
  | 'gym'
  | 'monthly-reports';

export type LifeOsModule = {
  id: LifeOsModuleId;
  label: string;
};

export type ThemeColorTokens = {
  background: string;
  surface: string;
  surfaceSelected: string;
  border: string;
  accent: string;
  accentSoft: string;
  lavender: string;
  text: string;
  textSecondary: string;
};
