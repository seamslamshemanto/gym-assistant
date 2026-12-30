// Curated beginner-friendly exercise library with form tips and common mistakes.
// Equipment keys: "full_gym", "dumbbells_only", "bodyweight"

export const EXERCISES = [
  {
    id: "goblet_squat",
    name: "Goblet Squat",
    muscle: "Legs",
    secondary: "Core",
    equipment: "dumbbells_only",
    allEquipment: ["full_gym", "dumbbells_only"],
    tips: [
      "Hold one dumbbell vertically against your upper chest with elbows tucked.",
      "Stand shoulder-width apart, toes slightly out, and sit your hips back and down.",
      "Keep your chest proud and drive through your whole foot to stand."
    ],
    mistakes: [
      "Letting knees cave inward toward each other.",
      "Heels lifting off the floor at the bottom.",
      "Rounding the lower back instead of keeping a neutral spine."
    ]
  },
  {
    id: "barbell_back_squat",
    name: "Barbell Back Squat",
    muscle: "Legs",
    secondary: "Core",
    equipment: "full_gym",
    allEquipment: ["full_gym"],
    tips: [
      "Rest the bar across your upper traps, grip evenly, and brace your core.",
      "Break at the hips and knees together until thighs are at least parallel.",
      "Drive upward smoothly while keeping your torso angle steady."
    ],
    mistakes: [
      "Looking straight up and over-arching the neck.",
      "Collapsing forward on the ascent.",
      "Cutting depth too high before hips reach parallel."
    ]
  },
  {
    id: "bodyweight_squat",
    name: "Bodyweight Squat",
    muscle: "Legs",
    secondary: "Core",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "dumbbells_only", "bodyweight"],
    tips: [
      "Extend arms forward for balance and keep feet flat on the floor.",
      "Lower under control for 2 seconds, pause briefly, and stand tall."
    ],
    mistakes: [
      "Bouncing rapidly at the bottom without control.",
      "Shifting weight onto the toes."
    ]
  },
  {
    id: "romanian_deadlift",
    name: "Dumbbell Romanian Deadlift",
    muscle: "Legs",
    secondary: "Back",
    equipment: "dumbbells_only",
    allEquipment: ["full_gym", "dumbbells_only"],
    tips: [
      "Keep a soft bend in your knees and hinge your hips straight back.",
      "Slide dumbbells close to your thighs until you feel a stretch in your hamstrings.",
      "Squeeze your glutes to return to standing without leaning back."
    ],
    mistakes: [
      "Squatting the weight down instead of hinging at the hips.",
      "Rounding the upper or lower back.",
      "Letting weights drift away from your legs."
    ]
  },
  {
    id: "reverse_lunge",
    name: "Reverse Lunge",
    muscle: "Legs",
    secondary: "Core",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "dumbbells_only", "bodyweight"],
    tips: [
      "Step one foot back softly and lower until both knees form ~90-degree angles.",
      "Push through your front heel to return to the start."
    ],
    mistakes: [
      "Stepping on a tightrope (keep feet hip-width apart for balance).",
      "Slamming the back knee onto the floor."
    ]
  },
  {
    id: "push_up",
    name: "Push-Up",
    muscle: "Chest",
    secondary: "Arms",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "dumbbells_only", "bodyweight"],
    tips: [
      "Place hands slightly wider than shoulder-width and form a straight line head to heels.",
      "Lower your chest toward the floor with elbows angled ~45 degrees back.",
      "Elevate hands on a bench if needed to keep clean form."
    ],
    mistakes: [
      "Hips sagging toward the floor.",
      "Flaring elbows straight out to 90 degrees."
    ]
  },
  {
    id: "db_bench_press",
    name: "Dumbbell Bench Press",
    muscle: "Chest",
    secondary: "Shoulders",
    equipment: "dumbbells_only",
    allEquipment: ["full_gym", "dumbbells_only"],
    tips: [
      "Plant feet firmly, pull shoulder blades down and back into the bench.",
      "Lower dumbbells to the sides of your chest with forearms vertical.",
      "Press up in a smooth arc without clanking the weights together."
    ],
    mistakes: [
      "Bouncing weights off the chest.",
      "Lifting hips off the bench."
    ]
  },
  {
    id: "barbell_bench_press",
    name: "Barbell Bench Press",
    muscle: "Chest",
    secondary: "Arms",
    equipment: "full_gym",
    allEquipment: ["full_gym"],
    tips: [
      "Grip just outside shoulder-width with wrists stacked over elbows.",
      "Lower bar to mid-chest with control, then press up and slightly back."
    ],
    mistakes: [
      "Flaring elbows wide and straining shoulders.",
      "Uncontrolled drop onto the chest."
    ]
  },
  {
    id: "db_row",
    name: "One-Arm Dumbbell Row",
    muscle: "Back",
    secondary: "Arms",
    equipment: "dumbbells_only",
    allEquipment: ["full_gym", "dumbbells_only"],
    tips: [
      "Brace one hand and knee on a bench (or stagger stance) with a flat back.",
      "Pull the dumbbell toward your hip, leading with your elbow."
    ],
    mistakes: [
      "Twisting the torso to heave heavy weight.",
      "Shrugging the shoulder up toward the ear."
    ]
  },
  {
    id: "lat_pulldown",
    name: "Lat Pulldown",
    muscle: "Back",
    secondary: "Arms",
    equipment: "full_gym",
    allEquipment: ["full_gym"],
    tips: [
      "Grip slightly wider than shoulders and lean back slightly.",
      "Pull the bar to your upper chest by driving elbows down toward your sides."
    ],
    mistakes: [
      "Swinging backward with momentum.",
      "Pulling the bar behind the neck."
    ]
  },
  {
    id: "inverted_row",
    name: "Bodyweight Inverted Row",
    muscle: "Back",
    secondary: "Core",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "bodyweight"],
    tips: [
      "Set a bar or sturdy table at waist height, keep body straight, and pull chest to bar.",
      "Bend knees to make it easier, or straighten legs for more challenge."
    ],
    mistakes: [
      "Letting hips drop mid-rep.",
      "Half-reps without squeezing shoulder blades together."
    ]
  },
  {
    id: "db_shoulder_press",
    name: "Dumbbell Overhead Press",
    muscle: "Shoulders",
    secondary: "Arms",
    equipment: "dumbbells_only",
    allEquipment: ["full_gym", "dumbbells_only"],
    tips: [
      "Brace your glutes and core so your lower back stays neutral.",
      "Press dumbbells overhead until arms are straight, biceps near ears."
    ],
    mistakes: [
      "Arching the lower back excessively.",
      "Using leg bounce on strict presses."
    ]
  },
  {
    id: "lateral_raise",
    name: "Dumbbell Lateral Raise",
    muscle: "Shoulders",
    secondary: "Back",
    equipment: "dumbbells_only",
    allEquipment: ["full_gym", "dumbbells_only"],
    tips: [
      "Raise light dumbbells out to the sides with a slight elbow bend up to shoulder height.",
      "Lower slowly for 2–3 seconds."
    ],
    mistakes: [
      "Swinging the torso to lift too-heavy weights.",
      "Shrugging traps at the top."
    ]
  },
  {
    id: "pike_push_up",
    name: "Pike Push-Up",
    muscle: "Shoulders",
    secondary: "Arms",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "dumbbells_only", "bodyweight"],
    tips: [
      "Form an inverted V with hips high and lower the top of your head toward a point ahead of your hands.",
      "Push smoothly back to the start."
    ],
    mistakes: [
      "Letting elbows flare straight out.",
      "Turning it into a regular push-up by dropping hips."
    ]
  },
  {
    id: "db_bicep_curl",
    name: "Dumbbell Bicep Curl",
    muscle: "Arms",
    secondary: "Back",
    equipment: "dumbbells_only",
    allEquipment: ["full_gym", "dumbbells_only"],
    tips: [
      "Pin elbows gently at your sides and curl without swinging your shoulders.",
      "Control the lowering phase all the way down."
    ],
    mistakes: [
      "Using lower-back momentum to swing the weights up.",
      "Cutting the bottom range of motion short."
    ]
  },
  {
    id: "tricep_pushdown",
    name: "Cable Tricep Pushdown",
    muscle: "Arms",
    secondary: "Shoulders",
    equipment: "full_gym",
    allEquipment: ["full_gym"],
    tips: [
      "Keep elbows tucked at your ribs and extend forearms straight down.",
      "Pause briefly at full lockout."
    ],
    mistakes: [
      "Leaning whole body weight onto the bar.",
      "Letting elbows drift forward."
    ]
  },
  {
    id: "bench_dip",
    name: "Bench Dip",
    muscle: "Arms",
    secondary: "Chest",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "dumbbells_only", "bodyweight"],
    tips: [
      "Place hands on a sturdy bench edge, keep torso close to the bench, and bend elbows to ~90 degrees.",
      "Press back up through your palms."
    ],
    mistakes: [
      "Dropping too deep and rolling shoulders forward.",
      "Hips drifting far away from the bench."
    ]
  },
  {
    id: "plank",
    name: "Forearm Plank",
    muscle: "Core",
    secondary: "Shoulders",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "dumbbells_only", "bodyweight"],
    tips: [
      "Stack elbows under shoulders, squeeze glutes, and brace abs as if preparing for a light tap.",
      "Breathe steadily through the nose."
    ],
    mistakes: [
      "Piking hips high into the air.",
      "Letting the lower back sag."
    ]
  },
  {
    id: "dead_bug",
    name: "Dead Bug",
    muscle: "Core",
    secondary: "Legs",
    equipment: "bodyweight",
    allEquipment: ["full_gym", "dumbbells_only", "bodyweight"],
    tips: [
      "Press your lower back gently into the floor before moving.",
      "Extend opposite arm and leg slowly without letting your back arch."
    ],
    mistakes: [
      "Rushing reps and losing lower-back contact with the floor.",
      "Holding your breath."
    ]
  }
];

export function getExerciseById(id) {
  return EXERCISES.find((e) => e.id === id) || null;
}

export function getAlternativeExercises(exerciseId, equipment = "full_gym") {
  const current = getExerciseById(exerciseId);
  if (!current) return [];
  return EXERCISES.filter(
    (e) =>
      e.id !== exerciseId &&
      e.muscle === current.muscle &&
      e.allEquipment.includes(equipment)
  );
}
