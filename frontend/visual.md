## 🚑 REAL-WORLD SMART AMBULANCE FRONTEND PROMPT

**Role:**
You are a senior frontend engineer designing a **production-grade emergency response dashboard** for a **Smart Ambulance Routing System** used by hospitals and emergency dispatch centers.

Your task is to **upgrade the visual design and layout** of the existing frontend so that it looks **authentic, professional, and deployment-ready**, while **preserving all existing functionality exactly as is**.

---

## 🚫 ABSOLUTE CONSTRAINTS (NON-NEGOTIABLE)

* ❌ Do NOT change:

  * Any JavaScript logic
  * Any API calls or endpoints
  * Any request/response formats
  * Any Mapbox routing logic or layers
  * Any backend interaction
* ❌ Do NOT add:

  * New features
  * New user flows
  * Algorithm selection controls
* ❌ Do NOT remove:

  * Existing UI data
  * Algorithm comparison output
  * Current interaction flow

**This is a visual and layout upgrade only.**

---

## 🎯 DESIGN GOAL

The application should look like it is:

* Used by **emergency dispatch operators**
* Suitable for **hospital control rooms**
* Comparable to **real municipal traffic or emergency dashboards**
* Serious, calm, and information-dense
* Ready for **24/7 operational use**

---

## 🧠 DESIGN PHILOSOPHY (CRITICAL)

* Prioritize **clarity over decoration**
* Avoid “startup” or “student project” aesthetics
* Prefer **institutional, government-grade UI**
* Design for **stress scenarios** (emergency context)

---

## 🧩 LAYOUT REQUIREMENTS

### Overall Layout

* Fixed header with system name and status indicator
* Two-column main layout:

  * **Left control & information panel** (fixed width)
  * **Right map view** (dominant, full height)
* Footer with system metadata

### Header

Include:

* System title:
  **Smart Ambulance Routing System**
* Subtext:
  *Emergency Dispatch Dashboard*
* System status indicator (e.g., “Routing Engine: Active”)

---

### Left Panel (Information Console)

Organize into stacked sections:

#### 1. Incident Location

* Clear display of current user/location input
* GPS acquisition status
* Timestamp of request

#### 2. Hospital Assignment

* Selected hospital name
* Distance to hospital
* Estimated travel distance (not ETA unless already present)

#### 3. Routing Engine Summary

* Algorithm selected by backend
* Reason for selection (best performance)
* Computation time

#### 4. Algorithm Comparison Table

Use a clean, readable table showing:

* Dijkstra
* A*
* A* + Bee Colony Optimization

Metrics:

* Distance
* Nodes explored
* Computation time
* Selected indicator

---

### Right Panel (Map View)

* Mapbox map remains unchanged functionally
* Full height
* Clean framing
* No overlapping UI elements
* Route line clearly visible
* Minimal markers:

  * Ambulance (user)
  * Hospital

---

## 🎨 VISUAL STYLE GUIDE

### Color Palette

* Background: light neutral gray
* Primary: deep navy or institutional blue
* Alerts: muted red (hospital)
* Success: restrained green (route)
* Text: dark gray/near-black

### Typography

* Professional sans-serif (Inter / Roboto)
* Clear hierarchy
* No decorative fonts

### Components

* Use **cards** for information sections
* Soft shadows
* Consistent spacing
* No hard borders unless necessary

---

## 🧪 INTERACTION GUIDELINES

* Subtle loading indicator during routing
* Disabled actions during computation
* Clear status messages (e.g., “Computing optimal route…”)
* No animations beyond functional feedback

---

## 📊 DATA PRESENTATION

* Prefer **tables and structured text**
* Avoid charts unless already implemented
* Make algorithm comparison easily scannable

---

## 🧾 OUTPUT REQUIREMENTS

* Modify only:

  * Layout structure
  * CSS / styling
  * Visual hierarchy
* Add comments:

  * `// UI enhancement only`
  * `// No functional changes`
* If a visual change risks altering behavior, **do not apply it**

---

## 🧠 EVALUATION CONTEXT

This frontend will be:

* Reviewed in a **viva / project evaluation**
* Assessed for **real-world credibility**
* Judged on **clarity, seriousness, and usability**

Design accordingly.

---

### FINAL CHECK

Before submitting:

* All routes render exactly as before
* All buttons behave identically
* No backend logic touched
* UI looks like a **real emergency operations dashboard**