import { Account, GeneratedApplication, OnboardingState, UserProfile } from "@/lib/types";

export const PROFILE_STORAGE_KEY = "job-assistant.profile";
export const APPLICATION_HISTORY_KEY = "job-assistant.history";
export const ACCOUNT_STORAGE_KEY = "job-assistant.account";
export const ONBOARDING_STORAGE_KEY = "job-assistant.onboarding";

export const defaultProfile: UserProfile = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  linkedIn: "",
  website: "",
  summary: "",
  skills: [],
  languages: [],
  experience: [],
  education: [],
};

export const defaultOnboardingState: OnboardingState = {
  accountCreated: false,
  profileCompleted: false,
  onboardingFinished: false,
  completedAt: null,
};

export function readLocalStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const value = window.localStorage.getItem(key);
    if (!value) {
      return fallback;
    }

    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function writeLocalStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

export function loadProfile(): UserProfile {
  return readLocalStorage<UserProfile>(PROFILE_STORAGE_KEY, defaultProfile);
}

export function saveProfile(profile: UserProfile) {
  writeLocalStorage(PROFILE_STORAGE_KEY, profile);
}

export function loadApplicationHistory(): GeneratedApplication[] {
  return readLocalStorage<GeneratedApplication[]>(APPLICATION_HISTORY_KEY, []);
}

export function saveApplicationHistory(history: GeneratedApplication[]) {
  writeLocalStorage(APPLICATION_HISTORY_KEY, history);
}

export function loadAccount(): Account | null {
  return readLocalStorage<Account | null>(ACCOUNT_STORAGE_KEY, null);
}

export function saveAccount(account: Account) {
  writeLocalStorage(ACCOUNT_STORAGE_KEY, account);
}

export function loadOnboardingState(): OnboardingState {
  return readLocalStorage<OnboardingState>(ONBOARDING_STORAGE_KEY, defaultOnboardingState);
}

export function saveOnboardingState(state: OnboardingState) {
  writeLocalStorage(ONBOARDING_STORAGE_KEY, state);
}

export function markProfileCompleted() {
  saveOnboardingState({
    accountCreated: true,
    profileCompleted: true,
    onboardingFinished: false,
    completedAt: new Date().toISOString(),
  });
}

export function finishOnboarding() {
  saveOnboardingState({
    accountCreated: true,
    profileCompleted: true,
    onboardingFinished: true,
    completedAt: new Date().toISOString(),
  });
}

export function createAccount(account: Omit<Account, "createdAt">) {
  const payload: Account = {
    ...account,
    createdAt: new Date().toISOString(),
  };

  saveAccount(payload);
  saveOnboardingState({
    accountCreated: true,
    profileCompleted: false,
    onboardingFinished: false,
    completedAt: null,
  });

  return payload;
}

export function resetOnboarding() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(ACCOUNT_STORAGE_KEY);
  window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
}

export function isOnboardingComplete() {
  const state = loadOnboardingState();
  return state.accountCreated && state.profileCompleted && state.onboardingFinished;
}
