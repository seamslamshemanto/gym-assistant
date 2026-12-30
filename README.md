# Gym Assistant

A calm, beginner-friendly **Gym Assistant** web & Android app built with vanilla HTML, CSS, JavaScript, Firebase, and Capacitor.

**Live Demo:** https://gym-assistant-168b0.web.app

## Features
- **Authentication & Security:** Email/Password & Google Sign-In, email verification, password reset, account + Firestore data deletion, and per-user Cloud Firestore security rules.
- **Dashboard & Profile:** Today's workout, animated water intake ring, 7-day activity tracker, streak counter (counting planned rest days), `kg/cm` ↔ `lb/ft-in` unit switching, JSON export, data reset, and Youth Safety Mode (hides calorie/macro/fat-loss features under age 18).
- **Fitness Calculators:** BMI, BMR (Mifflin-St Jeor), Daily Calories (TDEE), Protein & Macros, One-Rep Max (Epley), Water Intake, and Barbell Plate Loader.
- **Workout Planner, Library & Log:** Personalized weekly splits with exercise swapping, searchable/filterable exercise library with form tips and common mistakes, and workout logging with automatic Personal Record (PR) detection.
- **Progress, Timer & Achievements:** SVG charts for body weight, estimated 1RM, and session volume; Rest & Interval timers with Web Audio API chimes; milestone and streak badges.
- **PWA & Android:** Installable Progressive Web App with offline caching (`sw.js`) plus a standalone Capacitor Android project (`android/`).

## Tech Stack
- **Frontend:** HTML5, CSS3 (Dark/Light themes, Glassmorphism, `prefers-reduced-motion`), Vanilla ES Modules
- **Backend:** Firebase Authentication, Cloud Firestore (with offline persistence), Firebase Hosting
- **Mobile:** Progressive Web App (`manifest.json`, `sw.js`) + Capacitor Android

## Local Setup
1. Clone the repository and open `js/firebase-config.js` to add your Firebase project config.
2. Serve locally with any static HTTP server:
   ```bash
   npx serve .
   ```
3. Deploy to Firebase Hosting & Firestore Rules:
   ```bash
   firebase deploy --only hosting,firestore:rules
   ```
