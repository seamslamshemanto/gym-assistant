// Achievements page: milestone & streak badges (counting planned rest days).

import { appState, getTodayKey } from "./state.js";
import { computeStreak } from "./planner.js";

export function evaluateAchievements(state = appState) {
  const workouts = state.workoutLogs?.length || 0;
  const prs = Object.keys(state.personalRecords || {}).length;
  const streak = computeStreak(state.workoutLogs, state.planSettings);
  const todayWater = Number(state.waterLogs?.[getTodayKey()] || 0);
  const waterGoal = Number(state.profile?.waterGoalMl || 2600);

  return [
    {
      id: "first_session",
      title: "First Step",
      desc: "Log your very first workout session.",
      unlocked: workouts >= 1,
      progress: `${Math.min(1, workouts)} / 1 workout`
    },
    {
      id: "streak_3",
      title: "3-Day Momentum",
      desc: "Maintain a 3-day streak (planned rest days count).",
      unlocked: streak >= 3,
      progress: `${Math.min(3, streak)} / 3 days`
    },
    {
      id: "streak_7",
      title: "Full Week Strong",
      desc: "Keep a 7-day streak including planned rest days.",
      unlocked: streak >= 7,
      progress: `${Math.min(7, streak)} / 7 days`
    },
    {
      id: "streak_30",
      title: "Monthly Discipline",
      desc: "Reach a 30-day consistent training streak.",
      unlocked: streak >= 30,
      progress: `${Math.min(30, streak)} / 30 days`
    },
    {
      id: "workouts_5",
      title: "Habit Builder",
      desc: "Complete 5 total workout sessions.",
      unlocked: workouts >= 5,
      progress: `${Math.min(5, workouts)} / 5 workouts`
    },
    {
      id: "workouts_25",
      title: "Dedicated Athlete",
      desc: "Complete 25 total workout sessions.",
      unlocked: workouts >= 25,
      progress: `${Math.min(25, workouts)} / 25 workouts`
    },
    {
      id: "first_pr",
      title: "Personal Best",
      desc: "Set your first Personal Record on any lift.",
      unlocked: prs >= 1,
      progress: `${Math.min(1, prs)} / 1 PR`
    },
    {
      id: "hydration_goal",
      title: "Hydration Hero",
      desc: "Reach 100% of your daily water intake goal.",
      unlocked: todayWater >= waterGoal,
      progress: `${Math.min(100, Math.round((todayWater / waterGoal) * 100))}% today`
    }
  ];
}

export function renderAchievements(container) {
  if (!container) return;
  const badges = evaluateAchievements(appState);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Achievements</h2>
        <p class="muted-text">${unlockedCount} of ${badges.length} badges unlocked · Planned rest days count toward streaks.</p>
      </div>
    </div>

    <div class="library-grid">
      ${badges
        .map(
          (b) => `
          <article class="glass-card card ${b.unlocked ? "card--accent" : "card--locked"}">
            <div class="card-header">
              <h3>${b.title}</h3>
              <span class="badge ${b.unlocked ? "badge--success" : ""}">
                ${b.unlocked ? "Unlocked" : "Locked"}
              </span>
            </div>
            <p class="muted-text">${b.desc}</p>
            <div class="muted-text" style="font-size:0.82rem;">Progress: ${b.progress}</div>
          </article>
        `
        )
        .join("")}
    </div>
  `;
}
