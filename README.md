# PULSEFIT - Modern High-Energy Gym Website

🌐 **Live Website:** https://pulsefit-gym-cvm3.onrender.com/

A high-performance, dark-aesthetic gym and athletic club website built with modern HTML5, Tailwind CSS, custom CSS animations, vanilla JavaScript, and a Python + SQLite backend.

---

## ⚡ Live Features

1. **High-Voltage Hero Section**:
   - Compelling athletic branding with neon lime (`#ccff00`) and high-impact crimson accents.
   - Live flash offer countdown ticker for a 7-day VIP Pass.
   - Quick trial pass activation widget.
   - Verified 5-star social proof and stats counters.

2. **Interactive Weekly Class Timetable**:
   - Filter by day of the week (Monday through Sunday or All Days).
   - Filter by discipline: **HIIT**, **Strength**, **Boxing**, **Cycling**, **Pilates**, and **Functional**.
   - Spots remaining counter and direct modal reservation per class.

3. **Live BMI & Caloric Intake (TDEE) Calculator**:
   - Metric (`kg`/`cm`) and Imperial (`lbs`/`ft` & `in`) measurement toggle.
   - Live visual health gauge and needle indicator for Underweight, Normal, Overweight, and Obese ranges.
   - Mifflin-St Jeor TDEE calculation with breakdown for **Fat Loss** (-500 kcal), **Maintenance**, and **Lean Bulk** (+350 kcal).

4. **Interactive Membership Pricing**:
   - Monthly vs. Annual toggle with automatic 25% discount switch.
   - Three tiers: **Starter Core** ($29/mo), **Pro Athlete** ($59/mo - Most Popular), and **Elite VIP** ($99/mo).
   - Feature comparison checklists and direct pass activation buttons.

5. **Facility & Equipment Showcase**:
   - Interactive category filter: Strength Floor, Performance Turf & Cardio, Recovery Spa & Cold Plunges.

6. **Elite Coaches Spotlight**:
   - Coach bios, certifications (CSCS, USAW, Olympic disciplines), and private consultation booking triggers.

7. **Lead Capture & Booking Modal**:
   - Interactive floating modal with validation, responsive feedback, and toast notification alerts.

---

## 🚀 How to Run

Because this site uses pure standard web technologies with Tailwind CDN and Lucide icons, **no build step or `npm install` is required**.

1. Simply open [`index.html`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/pulsefit-gym/index.html) in your favorite web browser (Google Chrome, Microsoft Edge, Firefox, Brave, Safari).
2. Alternatively, if you use VS Code / Antigravity's Live Server extension, right-click `index.html` and select **"Open with Live Server"**.

---

## 📂 Project Structure

```
pulsefit-gym/
├── index.html          # Main HTML structure with semantic sections & modal
├── css/
│   └── style.css       # Custom athletic typography, neon glow, custom scrollbars & gauges
├── js/
│   └── main.js         # Interactive class schedule filter, BMI calculator, pricing switch, modals & toasts
└── README.md           # Documentation & guide
```

---

## 🛠️ How to Customize

- **Branding & Gym Name**: Search for `PULSEFIT` in `index.html` and replace it with your gym name.
- **Color Theme**: Change the `--color-primary` (`#ccff00`) in `css/style.css` to any brand color (e.g., Electric Cyan `#00f0ff` or Fire Orange `#ff6b00`).
- **Class Schedule**: Add or update classes in the `scheduleData` array in [`js/main.js`](file:///C:/Users/ASUS/.gemini/antigravity/scratch/pulsefit-gym/js/main.js).
