export type WorkExperience = {
  id: string;
  role: string;
  company: string;
  startDate: string;
  endDate: string;
  description: string;
};

export type EducationEntry = {
  id: string;
  institution: string;
  degree: string;
  startDate: string;
  endDate: string;
  description: string;
};

export type UserProfile = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedIn: string;
  website: string;
  summary: string;
  skills: string[];
  languages: string[];
  experience: WorkExperience[];
  education: EducationEntry[];
};

export type JobDetails = {
  title: string;
  company: string;
  description: string;
  requiredSkills: string[];
  responsibilities: string[];
  qualifications: string[];
};

export type MatchAnalysis = {
  score: number;
  matchingSkills: string[];
  missingSkills: string[];
};

export type GeneratedApplication = {
  id: string;
  createdAt: string;
  jobTitle: string;
  company: string;
  content: string;
  matchScore: number;
  missingSkills: string[];
};

export type Account = {
  fullName: string;
  email: string;
  createdAt: string;
};

export type OnboardingState = {
  accountCreated: boolean;
  profileCompleted: boolean;
  onboardingFinished: boolean;
  completedAt: string | null;
};
