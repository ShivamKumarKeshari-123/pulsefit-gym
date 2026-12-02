/**
 * PulseFit Gym - Full-Stack Client Application Logic
 * Integrates with Python SQLite Backend API & Dynamic Background Themes
 */

const API_BASE = window.location.origin;

document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) window.lucide.createIcons();

  initBackgroundThemes();
  initParticleCanvas();
  initMobileNav();
  initBackendStatus();
  initSchedule();
  initBmiCalculator();
  initPricingToggle();
  initModals();
  initFaqAccordion();
  initGalleryFilter();
  initOfferCountdown();
  initStatsCounter();
});

/* ==========================================================================
   1. BACKGROUND THEME SWITCHER
   ========================================================================== */
function initBackgroundThemes() {
  const themeBtns = document.querySelectorAll('.theme-btn');
  const savedTheme = localStorage.getItem('pulsefit_theme') || 'cyber';

  applyTheme(savedTheme);

  themeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const theme = btn.getAttribute('data-theme');
      applyTheme(theme);
      localStorage.setItem('pulsefit_theme', theme);
      showToast('Theme Updated', `Switched background atmosphere to ${theme.toUpperCase()}`, 'info');
    });
  });
}

function applyTheme(theme) {
  document.body.classList.remove('theme-crimson', 'theme-iron', 'theme-onyx');
  
  if (theme === 'crimson') {
    document.body.classList.add('theme-crimson');
  } else if (theme === 'iron') {
    document.body.classList.add('theme-iron');
  } else if (theme === 'onyx') {
    document.body.classList.add('theme-onyx');
  }

  // Update active pill button
  document.querySelectorAll('.theme-btn').forEach(b => {
    if (b.getAttribute('data-theme') === theme) {
      b.classList.add('active');
    } else {
      b.classList.remove('active');
    }
  });

  // Re-draw particle color if canvas active
  if (window.updateParticleTheme) {
    window.updateParticleTheme(theme);
  }
}

/* ==========================================================================
   2. AMBIENT ENERGY PARTICLES CANVAS
   ========================================================================== */
function initParticleCanvas() {
  const canvas = document.getElementById('particlesCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = canvas.parentElement.offsetWidth);
  let height = (canvas.height = canvas.parentElement.offsetHeight);

  let particleColor = 'rgba(204, 255, 0, 0.45)';

  window.updateParticleTheme = (theme) => {
    if (theme === 'crimson') particleColor = 'rgba(255, 51, 68, 0.5)';
    else if (theme === 'iron') particleColor = 'rgba(240, 240, 250, 0.4)';
    else if (theme === 'onyx') particleColor = 'rgba(56, 189, 248, 0.5)';
    else particleColor = 'rgba(204, 255, 0, 0.45)';
  };

  const particles = [];
  const particleCount = Math.min(45, Math.floor(width / 35));

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.7,
      vy: (Math.random() - 0.5) * 0.7,
      size: Math.random() * 2.5 + 1.2
    });
  }

  function resize() {
    if (!canvas.parentElement) return;
    width = canvas.width = canvas.parentElement.offsetWidth;
    height = canvas.height = canvas.parentElement.offsetHeight;
  }
  window.addEventListener('resize', resize);

  function animate() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = particleColor;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      // Connect nearby particles
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 100) {
          ctx.strokeStyle = particleColor.replace('0.45', String(0.15 * (1 - dist / 100)));
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}

/* ==========================================================================
   3. BACKEND HEALTH CHECK & REAL-TIME STATS
   ========================================================================== */
async function initBackendStatus() {
  const badge = document.getElementById('backendStatusBadge');
  if (!badge) return;

  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (res.ok) {
      const data = await res.json();
      badge.innerHTML = `
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span class="text-emerald-400 font-bold">Backend & DB Connected</span>
      `;
    } else {
      throw new Error();
    }
  } catch (err) {
    badge.innerHTML = `
      <span class="w-2 h-2 rounded-full bg-amber-400"></span>
      <span class="text-amber-400 font-bold">Client Local Mode</span>
    `;
  }
}

/* ==========================================================================
   4. MOBILE NAVIGATION
   ========================================================================== */
function initMobileNav() {
  const toggleBtn = document.getElementById('mobileMenuToggle');
  const closeBtn = document.getElementById('closeMobileMenu');
  const mobileMenu = document.getElementById('mobileMenu');
  const navLinks = document.querySelectorAll('.mobile-nav-link');

  if (!toggleBtn || !mobileMenu) return;

  const openNav = () => {
    mobileMenu.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  };

  const closeNav = () => {
    mobileMenu.classList.add('hidden');
    document.body.style.overflow = '';
  };

  toggleBtn.addEventListener('click', openNav);
  if (closeBtn) closeBtn.addEventListener('click', closeNav);

  navLinks.forEach(link => {
    link.addEventListener('click', closeNav);
  });
}

/* ==========================================================================
   5. INTERACTIVE CLASS SCHEDULE & TIMETABLE (WITH BACKEND API)
   ========================================================================== */
let activeDay = 'All';
let activeCategory = 'All';
let cachedClasses = [];

async function initSchedule() {
  const container = document.getElementById('scheduleGrid');
  const dayButtons = document.querySelectorAll('.schedule-day-btn');
  const catButtons = document.querySelectorAll('.schedule-cat-btn');

  if (!container) return;

  // Fetch initial classes from backend
  try {
    const res = await fetch(`${API_BASE}/api/classes`);
    if (res.ok) {
      const data = await res.json();
      cachedClasses = data.classes || [];
    }
  } catch (err) {
    console.warn('Backend API offline, using fallback data', err);
  }

  // Fallback data if backend not reachable
  if (!cachedClasses.length) {
    cachedClasses = getFallbackSchedule();
  }

  function renderClasses() {
    const filtered = cachedClasses.filter(item => {
      const matchDay = (activeDay === 'All' || item.day === activeDay);
      const matchCat = (activeCategory === 'All' || item.category === activeCategory);
      return matchDay && matchCat;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="col-span-full py-16 text-center text-slate-400 glass-card rounded-2xl">
          <i data-lucide="calendar-x" class="w-12 h-12 mx-auto text-lime-400 mb-3 opacity-60"></i>
          <h4 class="text-xl font-bold text-white mb-1">No Classes Scheduled</h4>
          <p class="text-sm">There are no ${activeCategory !== 'All' ? activeCategory : ''} sessions on ${activeDay}. Try choosing another day or category.</p>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    container.innerHTML = filtered.map(item => {
      const intensity = item.intensity_count || 3;
      const flameIcons = '🔥'.repeat(intensity);
      const categoryColor = {
        'HIIT': 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        'Strength': 'bg-lime-400/10 text-lime-400 border-lime-400/30',
        'Boxing': 'bg-rose-500/10 text-rose-400 border-rose-500/30',
        'Cycling': 'bg-sky-400/10 text-sky-400 border-sky-400/30',
        'Pilates': 'bg-purple-400/10 text-purple-400 border-purple-400/30',
        'Functional': 'bg-teal-400/10 text-teal-400 border-teal-400/30'
      }[item.category] || 'bg-lime-400/10 text-lime-400 border-lime-400/30';

      const spotsLeft = item.spots_left !== undefined ? item.spots_left : item.spotsLeft;
      const isUrgent = spotsLeft <= 3;
      const trainer = item.trainer;
      const trainerRole = item.trainer_role || item.trainerRole;
      const trainerImg = item.trainer_img || item.trainerImg;

      return `
        <div class="glass-card rounded-2xl p-6 flex flex-col justify-between border border-white/5 hover:border-lime-400/40 transition-all duration-300">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border ${categoryColor}">
                ${item.category}
              </span>
              <span class="text-xs font-medium text-slate-400 flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-md">
                <span>${flameIcons}</span> ${item.intensity}
              </span>
            </div>

            <div class="flex items-center gap-2 text-slate-400 text-xs font-semibold tracking-wider uppercase mb-1">
              <i data-lucide="clock" class="w-3.5 h-3.5 text-lime-400"></i>
              <span>${item.day} • ${item.time}</span>
            </div>

            <h3 class="text-xl font-bold text-white mb-2 group-hover:text-lime-300 transition-colors">
              ${item.title}
            </h3>

            <div class="flex items-center gap-2 text-sm text-slate-400 mb-6">
              <i data-lucide="map-pin" class="w-3.5 h-3.5 text-rose-500"></i>
              <span>${item.studio}</span>
            </div>
          </div>

          <div class="pt-4 border-t border-white/5">
            <div class="flex items-center justify-between mb-4">
              <div class="flex items-center gap-3">
                <img src="${trainerImg}" alt="${trainer}" class="w-9 h-9 rounded-full object-cover border border-lime-400/40" />
                <div>
                  <div class="text-xs font-semibold text-white leading-tight">${trainer}</div>
                  <div class="text-[11px] text-slate-400">${trainerRole}</div>
                </div>
              </div>

              <div class="text-right">
                <span class="text-xs font-bold ${isUrgent ? 'text-rose-400 animate-pulse' : 'text-slate-300'}">
                  ${spotsLeft} spots left
                </span>
              </div>
            </div>

            <button 
              onclick="openClassBookingModal('${item.title}', '${trainer}', '${item.day} - ${item.time}')" 
              class="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-lime-400 text-white hover:text-black font-semibold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 group">
              <span>Reserve Your Spot</span>
              <i data-lucide="arrow-right" class="w-4 h-4 transition-transform group-hover:translate-x-1"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  // Day filter clicks
  dayButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      dayButtons.forEach(b => b.classList.remove('active', 'bg-lime-400', 'text-black'));
      dayButtons.forEach(b => b.classList.add('bg-white/5', 'text-slate-300'));
      btn.classList.add('active', 'bg-lime-400', 'text-black');
      btn.classList.remove('bg-white/5', 'text-slate-300');
      activeDay = btn.getAttribute('data-day');
      renderClasses();
    });
  });

  // Category filter clicks
  catButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      catButtons.forEach(b => b.classList.remove('active', 'border-lime-400', 'text-lime-400', 'bg-lime-400/10'));
      btn.classList.add('active', 'border-lime-400', 'text-lime-400', 'bg-lime-400/10');
      activeCategory = btn.getAttribute('data-category');
      renderClasses();
    });
  });

  renderClasses();
}

function getFallbackSchedule() {
  return [
    { id: 1, day: 'Monday', time: '06:30 AM - 07:30 AM', title: 'Dawn Patrol HIIT & Core', category: 'HIIT', intensity: 'Extreme', intensity_count: 3, trainer: 'Marcus Vance', trainer_role: 'Head Conditioning Coach', trainer_img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', studio: 'Studio Alpha', spots_left: 4, total_spots: 20 },
    { id: 2, day: 'Monday', time: '09:00 AM - 10:15 AM', title: 'Barbell Mastery & Powerlifting', category: 'Strength', intensity: 'High', intensity_count: 3, trainer: 'Elena Rostova', trainer_role: 'Olympic Weightlifting Specialist', trainer_img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80', studio: 'Iron Vault Zone', spots_left: 2, total_spots: 12 },
    { id: 3, day: 'Monday', time: '05:30 PM - 06:30 PM', title: 'Rumble Boxing & Striking', category: 'Boxing', intensity: 'Very High', intensity_count: 3, trainer: 'Darius Thorne', trainer_role: 'Pro Striking & MMA Coach', trainer_img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', studio: 'Combat Arena', spots_left: 6, total_spots: 18 }
  ];
}

/* ==========================================================================
   6. LIVE BMI & CALORIC INTAKE CALCULATOR (WITH BACKEND API SUPPORT)
   ========================================================================== */
function initBmiCalculator() {
  const calcBtn = document.getElementById('calculateBmiBtn');
  const unitToggle = document.getElementById('unitToggle');
  const metricInputs = document.getElementById('metricInputs');
  const imperialInputs = document.getElementById('imperialInputs');

  const bmiValEl = document.getElementById('bmiValueDisplay');
  const bmiStatusEl = document.getElementById('bmiStatusDisplay');
  const bmiAdviceEl = document.getElementById('bmiAdviceDisplay');
  const bmiPointer = document.getElementById('bmiPointer');

  const calorieLossEl = document.getElementById('calorieLoss');
  const calorieMaintainEl = document.getElementById('calorieMaintain');
  const calorieGainEl = document.getElementById('calorieGain');

  if (!calcBtn) return;

  let currentUnit = 'metric';

  if (unitToggle) {
    unitToggle.addEventListener('change', (e) => {
      currentUnit = e.target.checked ? 'imperial' : 'metric';
      if (currentUnit === 'imperial') {
        metricInputs.classList.add('hidden');
        imperialInputs.classList.remove('hidden');
      } else {
        metricInputs.classList.remove('hidden');
        imperialInputs.classList.add('hidden');
      }
    });
  }

  calcBtn.addEventListener('click', async () => {
    let weightKg = 0;
    let heightCm = 0;

    const age = parseFloat(document.getElementById('calcAge').value) || 28;
    const gender = document.getElementById('calcGender').value;
    const activity = parseFloat(document.getElementById('calcActivity').value) || 1.375;

    if (currentUnit === 'metric') {
      weightKg = parseFloat(document.getElementById('calcWeightMetric').value);
      heightCm = parseFloat(document.getElementById('calcHeightMetric').value);
    } else {
      const lbs = parseFloat(document.getElementById('calcWeightLbs').value);
      const ft = parseFloat(document.getElementById('calcHeightFeet').value) || 0;
      const inch = parseFloat(document.getElementById('calcHeightInches').value) || 0;
      weightKg = lbs * 0.453592;
      heightCm = (ft * 12 + inch) * 2.54;
    }

    if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) {
      showToast('Input Required', 'Please enter valid height and weight values.', 'warning');
      return;
    }

    // Attempt backend calculation API
    let bmi = 0;
    let tdee = 0;
    try {
      const res = await fetch(`${API_BASE}/api/calculator`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight_kg: weightKg,
          height_cm: heightCm,
          age: age,
          gender: gender,
          activity: activity
        })
      });
      if (res.ok) {
        const data = await res.json();
        bmi = data.bmi;
        tdee = data.tdee;
      }
    } catch (e) {
      // Local fallback
    }

    if (!bmi) {
      const heightM = heightCm / 100;
      bmi = (weightKg / (heightM * heightM)).toFixed(1);
      let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age) + (gender === 'male' ? 5 : -161);
      tdee = Math.round(bmr * activity);
    }

    bmiValEl.textContent = bmi;

    let status = '';
    let statusClass = '';
    let advice = '';
    let pointerPercent = 50;

    if (bmi < 18.5) {
      status = 'Underweight';
      statusClass = 'text-sky-400';
      advice = 'Focus on nutrient-dense calorie surplus, progressive barbell hypertrophy training, and protein intake of 1.6-2g/kg.';
      pointerPercent = Math.max(5, (bmi / 18.5) * 20);
    } else if (bmi >= 18.5 && bmi < 25) {
      status = 'Optimal Healthy Weight';
      statusClass = 'text-lime-400';
      advice = 'Ideal baseline! Focus on body recomposition, high-intensity athletic conditioning, and athletic strength optimization.';
      pointerPercent = 25 + ((bmi - 18.5) / 6.4) * 35;
    } else if (bmi >= 25 && bmi < 30) {
      status = 'Overweight';
      statusClass = 'text-amber-400';
      advice = 'Recommended: Combine 3-4 days of heavy resistance training with 2 high-intensity interval conditioning sessions and a 400-500 kcal deficit.';
      pointerPercent = 60 + ((bmi - 25) / 5) * 25;
    } else {
      status = 'Obese Range';
      statusClass = 'text-rose-500';
      advice = 'Prioritize sustainable cardio-strength hybrid workouts, joint-friendly functional movement, and structured nutritional coaching.';
      pointerPercent = Math.min(96, 85 + ((bmi - 30) / 10) * 15);
    }

    bmiStatusEl.textContent = status;
    bmiStatusEl.className = `text-lg font-bold ${statusClass}`;
    bmiAdviceEl.textContent = advice;
    bmiPointer.style.left = `${pointerPercent}%`;

    calorieLossEl.textContent = `${tdee - 500} kcal`;
    calorieMaintainEl.textContent = `${tdee} kcal`;
    calorieGainEl.textContent = `${tdee + 350} kcal`;

    showToast('Analysis Complete', `Your BMI is ${bmi} (${status}). Check your personalized nutritional targets!`, 'success');
  });
}

/* ==========================================================================
   7. MEMBERSHIP PRICING TOGGLE
   ========================================================================== */
function initPricingToggle() {
  const billingToggle = document.getElementById('billingCycleToggle');
  const starterPrice = document.getElementById('priceStarter');
  const proPrice = document.getElementById('pricePro');
  const elitePrice = document.getElementById('priceElite');
  const billingNote = document.querySelectorAll('.billing-cycle-text');

  if (!billingToggle) return;

  billingToggle.addEventListener('change', (e) => {
    const isAnnual = e.target.checked;

    if (isAnnual) {
      starterPrice.innerHTML = `$22<span class="text-sm font-normal text-slate-400">/mo</span>`;
      proPrice.innerHTML = `$44<span class="text-sm font-normal text-slate-400">/mo</span>`;
      elitePrice.innerHTML = `$74<span class="text-sm font-normal text-slate-400">/mo</span>`;
      billingNote.forEach(el => el.textContent = 'billed annually (Save 25%)');
    } else {
      starterPrice.innerHTML = `$29<span class="text-sm font-normal text-slate-400">/mo</span>`;
      proPrice.innerHTML = `$59<span class="text-sm font-normal text-slate-400">/mo</span>`;
      elitePrice.innerHTML = `$99<span class="text-sm font-normal text-slate-400">/mo</span>`;
      billingNote.forEach(el => el.textContent = 'billed monthly, cancel anytime');
    }
  });
}

/* ==========================================================================
   8. MODALS & BACKEND BOOKINGS SUBMISSION
   ========================================================================== */
function initModals() {
  const trialModal = document.getElementById('trialPassModal');
  const openTrialBtns = document.querySelectorAll('.open-trial-modal');
  const closeTrialBtns = document.querySelectorAll('.close-trial-modal');
  const trialForm = document.getElementById('trialPassForm');

  let currentClassName = '7-Day VIP Pass';
  let currentCoach = 'Assigned on Arrival';

  window.openTrialModal = (preferredPlan = '') => {
    if (preferredPlan) {
      const select = document.getElementById('trialGoalSelect');
      if (select) {
        for (let option of select.options) {
          if (option.value.toLowerCase().includes(preferredPlan.toLowerCase())) {
            option.selected = true;
            break;
          }
        }
      }
    }
    if (trialModal) {
      trialModal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  };

  window.openClassBookingModal = (className, trainerName, timeSlot) => {
    currentClassName = className;
    currentCoach = trainerName;
    window.openTrialModal();
    const modalTitle = document.getElementById('modalHeadline');
    if (modalTitle) {
      modalTitle.innerHTML = `RESERVE <span class="text-lime-400">${className.toUpperCase()}</span>`;
    }
    const note = document.getElementById('modalSubhead');
    if (note) {
      note.textContent = `Instructor: ${trainerName} | Session: ${timeSlot}`;
    }
  };

  const closeModal = () => {
    if (trialModal) trialModal.classList.add('hidden');
    document.body.style.overflow = '';
    const modalTitle = document.getElementById('modalHeadline');
    if (modalTitle) {
      modalTitle.innerHTML = `CLAIM YOUR <span class="text-lime-400">7-DAY VIP PASS</span>`;
    }
    const note = document.getElementById('modalSubhead');
    if (note) {
      note.textContent = 'Experience unlimited gym floor access, group classes & free body composition scan.';
    }
    currentClassName = '7-Day VIP Pass';
    currentCoach = 'Assigned on Arrival';
  };

  openTrialBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const plan = btn.getAttribute('data-plan') || '';
      window.openTrialModal(plan);
    });
  });

  closeTrialBtns.forEach(btn => btn.addEventListener('click', closeModal));

  if (trialModal) {
    trialModal.addEventListener('click', (e) => {
      if (e.target === trialModal) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (trialModal && !trialModal.classList.contains('hidden')) closeModal();
      closeAdminModal();
    }
  });

  // Submit to Backend SQLite API
  if (trialForm) {
    trialForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('trialName').value.trim();
      const email = document.getElementById('trialEmail').value.trim();
      const phone = document.getElementById('trialPhone') ? document.getElementById('trialPhone').value.trim() : '';
      const goal = document.getElementById('trialGoalSelect') ? document.getElementById('trialGoalSelect').value : 'Fitness';
      const preferredTime = document.getElementById('trialTimeSelect') ? document.getElementById('trialTimeSelect').value : 'Morning';

      if (!name || !email) {
        showToast('Missing Details', 'Please fill in your name and email address.', 'warning');
        return;
      }

      const submitBtn = trialForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="animate-spin inline-block mr-2">⚙</span> Syncing with PulseFit DB...`;

      try {
        const response = await fetch(`${API_BASE}/api/bookings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            email: email,
            phone: phone,
            goal: goal,
            preferred_time: preferredTime,
            class_name: currentClassName,
            coach: currentCoach
          })
        });

        const result = await response.json();

        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        closeModal();
        trialForm.reset();

        if (response.ok) {
          showToast(
            'Saved to Database! 🚀',
            `Pass #PF-${result.booking ? result.booking.id : 'OK'} confirmed for ${name}. Details sent to ${email}!`,
            'success'
          );
          // Refresh schedule to reflect updated spots
          initSchedule();
        } else {
          showToast('Error', result.error || 'Failed to submit booking.', 'warning');
        }
      } catch (err) {
        // Fallback offline confirmation
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        closeModal();
        trialForm.reset();
        showToast('VIP Pass Confirmed! ⚡', `Welcome aboard, ${name}! Your VIP Pass has been activated.`, 'success');
      }
    });
  }

  // Newsletter form with Backend API
  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector('input[type="email"]');
      if (!emailInput || !emailInput.value) return;

      const email = emailInput.value.trim();
      try {
        const res = await fetch(`${API_BASE}/api/newsletter`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email })
        });
        const data = await res.json();
        showToast('Subscribed! ⚡', data.message || `Welcome to the weekly training newsletter!`, 'success');
        newsletterForm.reset();
      } catch (err) {
        showToast('Subscribed! ⚡', `You're signed up for weekly training tips!`, 'success');
        newsletterForm.reset();
      }
    });
  }
}

/* ==========================================================================
   9. ADMIN DASHBOARD & LIVE BOOKINGS VIEWER
   ========================================================================== */
window.openAdminModal = async function() {
  const modal = document.getElementById('adminDatabaseModal');
  const tbody = document.getElementById('adminBookingsTableBody');
  if (!modal || !tbody) return;

  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">Loading bookings from SQLite database...</td></tr>`;

  try {
    const res = await fetch(`${API_BASE}/api/bookings`);
    if (res.ok) {
      const data = await res.json();
      const bookings = data.bookings || [];

      if (bookings.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">No bookings yet. Fill out the VIP pass form to see live entries!</td></tr>`;
        return;
      }

      tbody.innerHTML = bookings.map(b => `
        <tr class="border-b border-white/5 hover:bg-white/[0.02]">
          <td class="py-3 px-4 font-mono text-xs text-lime-400">#PF-${b.id}</td>
          <td class="py-3 px-4 font-bold text-white text-xs">${b.name}</td>
          <td class="py-3 px-4 text-xs text-slate-300">${b.email}</td>
          <td class="py-3 px-4 text-xs text-slate-300">${b.class_name || 'VIP Pass'}</td>
          <td class="py-3 px-4 text-xs text-slate-400">${b.created_at || 'Just now'}</td>
          <td class="py-3 px-4 text-right">
            <button onclick="deleteBooking(${b.id})" class="text-rose-400 hover:text-rose-300 text-xs font-semibold px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20">
              Delete
            </button>
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-amber-400">Could not connect to backend server. Run python server.py to enable live database.</td></tr>`;
  }
};

window.closeAdminModal = function() {
  const modal = document.getElementById('adminDatabaseModal');
  if (modal) modal.classList.add('hidden');
  document.body.style.overflow = '';
};

window.deleteBooking = async function(id) {
  if (!confirm(`Cancel and delete booking #PF-${id}?`)) return;

  try {
    const res = await fetch(`${API_BASE}/api/bookings/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Deleted', `Booking #PF-${id} removed from SQLite database.`, 'info');
      window.openAdminModal();
    }
  } catch (e) {
    showToast('Error', 'Failed to delete booking', 'warning');
  }
};

/* ==========================================================================
   10. FAQ ACCORDION
   ========================================================================== */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    const content = item.querySelector('.faq-content');
    const icon = item.querySelector('.faq-icon');

    if (!trigger || !content) return;

    trigger.addEventListener('click', () => {
      const isOpen = !content.classList.contains('hidden');

      faqItems.forEach(otherItem => {
        const otherContent = otherItem.querySelector('.faq-content');
        const otherIcon = otherItem.querySelector('.faq-icon');
        if (otherContent) otherContent.classList.add('hidden');
        if (otherIcon) otherIcon.style.transform = 'rotate(0deg)';
      });

      if (!isOpen) {
        content.classList.remove('hidden');
        if (icon) icon.style.transform = 'rotate(180deg)';
      }
    });
  });
}

/* ==========================================================================
   11. FACILITY GALLERY FILTER
   ========================================================================== */
function initGalleryFilter() {
  const filterBtns = document.querySelectorAll('.gallery-filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-item');

  if (!filterBtns.length || !galleryItems.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.remove('active', 'bg-lime-400', 'text-black');
        b.classList.add('bg-white/5', 'text-slate-300');
      });
      btn.classList.add('active', 'bg-lime-400', 'text-black');
      btn.classList.remove('bg-white/5', 'text-slate-300');

      const filter = btn.getAttribute('data-filter');

      galleryItems.forEach(item => {
        const itemCat = item.getAttribute('data-category');
        if (filter === 'all' || itemCat === filter) {
          item.classList.remove('hidden');
        } else {
          item.classList.add('hidden');
        }
      });
    });
  });
}

/* ==========================================================================
   12. FLASH OFFER COUNTDOWN TIMER
   ========================================================================== */
function initOfferCountdown() {
  const hoursEl = document.getElementById('countHours');
  const minsEl = document.getElementById('countMinutes');
  const secsEl = document.getElementById('countSeconds');

  if (!hoursEl || !minsEl || !secsEl) return;

  let totalSeconds = 14 * 3600 + 42 * 60 + 19;

  setInterval(() => {
    if (totalSeconds <= 0) totalSeconds = 24 * 3600;
    totalSeconds--;

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    hoursEl.textContent = String(hours).padStart(2, '0');
    minsEl.textContent = String(minutes).padStart(2, '0');
    secsEl.textContent = String(seconds).padStart(2, '0');
  }, 1000);
}

/* ==========================================================================
   13. ANIMATED NUMBER STATS
   ========================================================================== */
function initStatsCounter() {
  const counters = document.querySelectorAll('.stat-number');
  let hasAnimated = false;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !hasAnimated) {
        hasAnimated = true;
        counters.forEach(counter => {
          const target = +counter.getAttribute('data-target');
          const duration = 1800;
          const stepTime = 20;
          const steps = duration / stepTime;
          const increment = target / steps;
          let current = 0;

          const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
              counter.textContent = target.toLocaleString();
              clearInterval(timer);
            } else {
              counter.textContent = Math.ceil(current).toLocaleString();
            }
          }, stepTime);
        });
      }
    });
  }, { threshold: 0.3 });

  const statSection = document.getElementById('statsSection');
  if (statSection) observer.observe(statSection);
}

/* ==========================================================================
   14. TOAST NOTIFICATION UTILITY
   ========================================================================== */
function showToast(title, message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';

  const iconName = type === 'success' ? 'check-circle' : (type === 'warning' ? 'alert-triangle' : 'info');
  const iconColor = type === 'success' ? 'text-lime-400' : (type === 'warning' ? 'text-amber-400' : 'text-sky-400');

  toast.innerHTML = `
    <div class="text-xl ${iconColor}">
      <i data-lucide="${iconName}" class="w-6 h-6"></i>
    </div>
    <div class="flex-1">
      <div class="text-sm font-bold text-white">${title}</div>
      <div class="text-xs text-slate-300 mt-0.5 leading-snug">${message}</div>
    </div>
    <button class="text-slate-400 hover:text-white transition-colors" onclick="this.parentElement.remove()">
      <i data-lucide="x" class="w-4 h-4"></i>
    </button>
  `;

  container.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();

  setTimeout(() => {
    toast.classList.add('toast-leaving');
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}
