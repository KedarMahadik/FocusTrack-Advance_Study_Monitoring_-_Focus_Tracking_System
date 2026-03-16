# 🎯 FocusTrack

**The Intelligent AI-Powered Study Monitor**

FocusTrack is a comprehensive productivity ecosystem designed to keep students accountable. By combining **Computer Vision** (for physical presence) and **Real-Time Content Analysis** (for digital focus), FocusTrack ensures your study hours are actually productive.

---

## 🚀 The Core Philosophy: "Time as a Score"

In FocusTrack, time isn't just a duration—it's your currency.

* **Focused Study:** Increases your score.
* **Distractions:** Triggers a **-2 minute penalty** after a short grace period.
* **Normalization:** Your final score is calculated as:
$$\text{Final Score} = \frac{\text{Actual Study Time} - \text{Total Penalties}}{\text{Scheduled Session Time}}$$



---

## 🛠️ Tech Stack

* **Frontend:** ReactJS + Vite
* **Styling:** Pure CSS (Modern UI with Flexbox/Grid)
* **Backend:** FastAPI (Python)
* **Database:** SQLite (Relational data for users & sessions)
* **AI/ML:** MediaPipe + BlazeFace (Face detection & Liveness)
* **Monitoring:** OpenCV (Face Tracking) & Chrome Extension API (URL/Content Tracking)

---

## 📋 System Architecture

### 1. User Journey

* **Auth:** Login/Register with secure profile management.
* **Dashboard:** High-level visualization of progress (Daily/Monthly/Yearly) using `Chart.js` or `Recharts`.
* **Classrooms:** Create or join groups via unique codes. Compare study plans and compete on the **Leaderboard**.
* **Scheduler:** Upload your specific study goals and subject area (e.g., "Computer Science - OS Exam") before starting.

### 2. The Monitoring Engine (Ready-Study-Go)

When the session begins, the system requests **Camera** and **Screen** permissions:

| Feature | Technology | Logic |
| --- | --- | --- |
| **Liveness Check** | MediaPipe + BlazeFace | Detects if a real human is present. If the face leaves the frame for >1 min, a warning sounds. At 2 mins, a penalty is applied. |
| **Content Filtering** | Chrome Tabs API | The system checks active URL titles and page metadata against your **Study Schedule**. |
| **Context Analysis** | NLP (FastAPI) | Compares current browser content to your "Branch/Subject." Watching a comedy video during "Math Study" triggers a penalty. |
| **Pomodoro Engine** | Custom JS | Automatically enforces the **25+5 rule** or creates a custom plan based on your initial focus assessment. |

---

## 📂 Project Structure

```text
focustrack/
├── backend/                # FastAPI Application
│   ├── main.py             # API Routes & Socket.io (for real-time flags)
│   ├── database.py         # SQLite & SQLAlchemy models
│   ├── ml_engine.py        # Logic for content relevancy checking
│   └── models/             # Pydantic schemas
├── frontend/               # React + Vite
│   ├── src/
│   │   ├── components/     # UI Elements (Modals, Timers, VideoFeed)
│   │   ├── hooks/          # useMediaPipe tracking logic
│   │   ├── pages/          # Login, Profile, Classroom, Session
│   │   └── styles/         # Normal CSS (modular files)
└── extension/              # Chrome Extension (Helper for content tracking)

```

---

## 🛡️ Admin Dashboard

The "Master View" for managing the ecosystem:

* **Active Monitor:** See real-time counts of active students.
* **Reward System:** Automate discount coupons or free subscriptions for top-tier focused users.
* **User Management:** One-click block for users misusing the platform.

---

## 🔒 Privacy & Data Policy

We believe in tracking, not spying.

* **No Storage of Content:** Browser history and video feeds are processed in **real-time** and are **never saved** to the database.
* **Saved Data:** Only essential metadata (Username, Branch, Cumulative Scores, Study Dots).

