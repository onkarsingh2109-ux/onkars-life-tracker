// Local Storage Engine Core Initializer
const STORE_KEY = "onkars_life_tracker_data_v1";

let appState = {
    settings: { securityPin: "", useSecurity: false },
    streaks: { current: 0, longest: 0, lastActiveDate: "" },
    habits: {
        workout: {},      // keyed by "YYYY-MM-DD" -> { done: true, notes: "" }
        faceYoga: {},     // keyed by "YYYY-MM-DD" -> { done: true, notes: "" }
        neckExercise: {}, // keyed by "YYYY-MM-DD" -> { done: true, notes: "" }
        videoEditing: {}  // keyed by "YYYY-MM-DD" -> { done: true, hours: 0, project: "", skill: "", notes: "" }
    },
    biometrics: [],       // Array of objects { date: "", weight: 0, chest: 0, waist: 0, arms: 0, thighs: 0, neck: 0 }
    photoVault: {},       // keyed by "Stage_Angle" -> base64 dataURI
    mindset: {},          // keyed by "YYYY-MM-DD" -> { mood: 5, energy: 5, stress: 5, journal: "", gratitude: "" }
    capitalFlow: [],      // Array of objects { date: "", type: "income|expense|savings|investment", desc: "", amount: 0 }
    goalsStack: []        // Array of objects { id: 123, category: "", text: "", completed: false }
};

// Weekly Program mapping matrix config
const WORKOUT_SCHEDULE = {
    1: "Monday: Pushups + Biceps",
    2: "Tuesday: Leg + Back",
    3: "Wednesday: Sapate + Forearms",
    4: "Thursday: Leg + Abs",
    5: "Friday: Pushups + Biceps",
    6: "Saturday: Leg + Shoulder",
    0: "Sunday: Abs Only"
};

let enteredPin = "";

// Lifecycle Bootstrap Initializer
window.addEventListener("DOMContentLoaded", () => {
    loadDataFromStorage();
    initSecurityLock();
    updateDateDisplay();
    renderDashboard();
    setupMatrixGrids();
    renderBiometrics();
    renderPhotoVault();
    renderMindsetLogs();
    renderCapitalLogs();
    renderGoalsMatrix();
    
    // Register Service Worker for strict PWA compliance offline execution
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js').catch(err => console.log("SW Registration failed", err));
    }
});

function getTodayString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function updateDateDisplay() {
    const dateStrEl = document.getElementById("current-date-str");
    if(dateStrEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateStrEl.innerText = new Date().toLocaleDateString('en-US', options);
    }
    
    // Set dynamic routine name label text inside dashboard context
    const currentDayOfWeek = new Date().getDay();
    const todayRoutineNameEl = document.getElementById("today-routine-name");
    const qcardWorkoutDescEl = document.getElementById("qcard-workout-desc");
    const workoutTodayBoxEl = document.getElementById("workout-today-box");
    
    if (todayRoutineNameEl) todayRoutineNameEl.innerText = WORKOUT_SCHEDULE[currentDayOfWeek];
    if (qcardWorkoutDescEl) qcardWorkoutDescEl.innerText = WORKOUT_SCHEDULE[currentDayOfWeek];
    if (workoutTodayBoxEl) workoutTodayBoxEl.innerHTML = `<strong>${WORKOUT_SCHEDULE[currentDayOfWeek]}</strong>`;
}

// Security Gateway Handlers
function initSecurityLock() {
    const lockScreen = document.getElementById("lock-screen");
    if (appState.settings.useSecurity && appState.settings.securityPin) {
        lockScreen.classList.remove("hidden");
        clearPin();
    } else {
        lockScreen.classList.add("hidden");
    }
}

function pressPin(num) {
    if (enteredPin.length < 4) {
        enteredPin += num;
        updatePinDots();
    }
}

function clearPin() {
    enteredPin = "";
    updatePinDots();
    document.getElementById("lock-error").innerText = "";
}

function updatePinDots() {
    const dots = document.querySelectorAll(".pin-dots .dot");
    dots.forEach((dot, idx) => {
        if (idx < enteredPin.length) dot.classList.add("active");
        else dot.classList.remove("active");
    });
}

function checkPin() {
    if (enteredPin === appState.settings.securityPin) {
        document.getElementById("lock-screen").classList.add("hidden");
    } else {
        document.getElementById("lock-error").innerText = "Invalid Security PIN. Access Denied.";
        clearPin();
    }
}

// Architecture Navigation Tabs Controller Engine
function switchTab(tabId) {
    document.querySelectorAll(".tab-view").forEach(view => view.classList.remove("active-view"));
    document.querySelectorAll(".nav-links li").forEach(li => li.classList.remove("active"));
    document.querySelectorAll(".mob-nav-item").forEach(item => item.classList.remove("active"));
    
    const TargetView = document.getElementById(`tab-${tabId}`);
    if (TargetView) TargetView.classList.add("active-view");
    
    // Desktop Nav highlighting updates
    const navItems = document.querySelectorAll(".nav-links li");
    navItems.forEach(li => {
        if(li.getAttribute("onclick") && li.getAttribute("onclick").includes(tabId)) {
            li.classList.add("active");
        }
    });

    // Sync views dynamically
    if (tabId === 'dashboard') { renderDashboard(); }
    
    // Auto collapse mobile drawer if open frame
    const sidebar = document.querySelector(".sidebar");
    if (sidebar) sidebar.classList.remove("open");
}

function toggleSidebar() {
    document.querySelector(".sidebar").classList.toggle("open");
}

// Data Processing Storage Handlers
function loadDataFromStorage() {
    const raw = localStorage.getItem(STORE_KEY);
    if(raw) {
        try {
            const parsed = JSON.parse(raw);
            appState = { ...appState, ...parsed };
        } catch(e) { console.error("Error reading application layout metadata execution context state stack", e); }
    }
}

function commitDataToStorage() {
    localStorage.setItem(STORE_KEY, JSON.stringify(appState));
}

// Metrics Engine & Streak Processing
function calculateStreakEngine() {
    const todayStr = getTodayString();
    let datesChecked = [];
    
    // Build aggregate list of dates with any habit done attributes set
    const allDates = new Set([
        ...Object.keys(appState.habits.workout),
        ...Object.keys(appState.habits.faceYoga),
        ...Object.keys(appState.habits.neckExercise),
        ...Object.keys(appState.habits.videoEditing)
    ]);

    let validDays = 0;
    allDates.forEach(dstr => {
        if (appState.habits.workout[dstr]?.done || appState.habits.faceYoga[dstr]?.done || 
            appState.habits.neckExercise[dstr]?.done || appState.habits.videoEditing[dstr]?.done) {
            datesChecked.push(dstr);
        }
    });

    datesChecked.sort((a,b) => new Date(b) - new Date(a)); // Descending order
    
    let currentStreak = 0;
    let tempStreak = 0;
    let longestStreak = appState.streaks.longest || 0;
    
    // Realtime chain checker calculation engine blocks
    let checkDate = new Date();
    // check if today or yesterday was checked to preserve ongoing chains
    let continuous = true;
    let dayCounter = 0;
    
    while(continuous && dayCounter < 90) {
        let dStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth()+1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
        if(appState.habits.workout[dStr]?.done || appState.habits.faceYoga[dStr]?.done || 
           appState.habits.neckExercise[dStr]?.done || appState.habits.videoEditing[dStr]?.done) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            if (dayCounter === 0) {
                // If today is empty, check yesterday to continue chain preservation
                checkDate.setDate(checkDate.getDate() - 1);
                let yStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth()+1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
                if(appState.habits.workout[yStr]?.done || appState.habits.faceYoga[yStr]?.done || 
                   appState.habits.neckExercise[yStr]?.done || appState.habits.videoEditing[yStr]?.done) {
                    // Continue from yesterday onwards
                    currentStreak = 0; // reset to compute properly from yesterday link
                    dayCounter++;
                    continue;
                }
            }
            continuous = false;
        }
        dayCounter++;
    }

    // Comprehensive global analysis metrics recalculation for longest string logs
    let sortedAsc = datesChecked.reverse();
    let currentLongest = 0;
    let trackerStreak = 0;
    let lastTime = null;

    sortedAsc.forEach(d => {
        let currTime = new Date(d);
        if(!lastTime) {
            trackerStreak = 1;
        } else {
            let diff = (currTime - lastTime) / (1000*60*60*24);
            if(diff <= 1.1) {
                trackerStreak++;
            } else {
                if(trackerStreak > currentLongest) currentLongest = trackerStreak;
                trackerStreak = 1;
            }
        }
        lastTime = currTime;
    });
    if(trackerStreak > currentLongest) currentLongest = trackerStreak;
    if(currentStreak > currentLongest) currentLongest = currentStreak;

    appState.streaks.current = currentStreak;
    appState.streaks.longest = currentLongest;
    commitDataToStorage();
}

function renderDashboard() {
    calculateStreakEngine();
    const todayStr = getTodayString();
    
    document.getElementById("chk-dash-workout").checked = !!appState.habits.workout[todayStr]?.done;
    document.getElementById("chk-dash-face").checked = !!appState.habits.faceYoga[todayStr]?.done;
    document.getElementById("chk-dash-neck").checked = !!appState.habits.neckExercise[todayStr]?.done;
    document.getElementById("chk-dash-video").checked = !!appState.habits.videoEditing[todayStr]?.done;
    
    document.getElementById("dash-curr-streak").innerText = `${appState.streaks.current} Days`;
    document.getElementById("dash-long-streak").innerText = `${appState.streaks.longest} Days`;
    
    // Total habit elements completion aggregate tracking logic 
    let totalPossibleHabitSlots = 4 * 90; 
    let checkDaysCount = 90;
    let filledSlots = 0;
    
    // Calculate 90 Days completion percent ratio metrics logs space
    let d = new Date();
    let itemsDoneCount = 0;
    for(let i=0; i<90; i++) {
        let pastStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        if(appState.habits.workout[pastStr]?.done) itemsDoneCount++;
        if(appState.habits.faceYoga[pastStr]?.done) itemsDoneCount++;
        if(appState.habits.neckExercise[pastStr]?.done) itemsDoneCount++;
        if(appState.habits.videoEditing[pastStr]?.done) itemsDoneCount++;
        d.setDate(d.getDate() - 1);
    }
    
    let overallPct = totalPossibleHabitSlots > 0 ? Math.round((itemsDoneCount / totalPossibleHabitSlots) * 100) : 0;
    document.getElementById("dash-overall-pct").innerText = `${overallPct}%`;
    
    // Progress Bar Master 90 Day Challenge mapping simulation
    let singleHabitStreakRepresentative = Math.min(90, Math.max(1, appState.streaks.current));
    document.getElementById("dash-90day-text").innerText = `Milestone Progress Day ${singleHabitStreakRepresentative} / 90`;
    document.getElementById("dash-90day-bar").style.width = `${(singleHabitStreakRepresentative / 90) * 100}%`;
    
    // Sync text labels display attributes
    if(appState.biometrics.length > 0) {
        document.getElementById("dash-weight-val").innerText = `${appState.biometrics[appState.biometrics.length - 1].weight || '--'} kg`;
    }
    if(appState.mindset[todayStr]) {
        document.getElementById("dash-mood-val").innerText = `${appState.mindset[todayStr].mood || '--'}/10`;
    }
    
    // Quick Capital metrics summaries calculation blocks 
    let incomeSum = 0, expenseSum = 0;
    appState.capitalFlow.forEach(tx => {
        if(tx.type === 'income') incomeSum += parseFloat(tx.amount || 0);
        if(tx.type === 'expense') expenseSum += parseFloat(tx.amount || 0);
    });
    let savingsNet = incomeSum - expenseSum;
    let savingsRate = incomeSum > 0 ? Math.round((savingsNet / incomeSum) * 100) : 0;
    
    document.getElementById("dash-savings-val").innerText = `₹${savingsNet}`;
    document.getElementById("dash-savings-rate").innerText = `${savingsRate}%`;
}

function toggleHabit(habitKey) {
    const todayStr = getTodayString();
    let targetObj;
    let isChecked = false;
    
    if(habitKey === 'workout') {
        targetObj = appState.habits.workout;
        isChecked = document.getElementById("chk-dash-workout").checked;
    } else if(habitKey === 'face-yoga') {
        targetObj = appState.habits.faceYoga;
        isChecked = document.getElementById("chk-dash-face").checked;
    } else if(habitKey === 'neck-exercise') {
        targetObj = appState.habits.neckExercise;
        isChecked = document.getElementById("chk-dash-neck").checked;
    } else if(habitKey === 'video-editing') {
        targetObj = appState.habits.videoEditing;
        isChecked = document.getElementById("chk-dash-video").checked;
    }
    
    if(targetObj) {
        if(!targetObj[todayStr]) targetObj[todayStr] = { done: false, notes: "" };
        targetObj[todayStr].done = isChecked;
        commitDataToStorage();
        calculateStreakEngine();
        setupMatrixGrids();
    }
}

// 90-Day Full Structural Grid Generation Matrix Engine blocks
function setupMatrixGrids() {
    renderSingleMatrix("workout-matrix", appState.habits.workout);
    renderSingleMatrix("face-matrix", appState.habits.faceYoga);
    renderSingleMatrix("neck-matrix", appState.habits.neckExercise);
    renderSingleMatrix("video-matrix", appState.habits.videoEditing);
}

function renderSingleMatrix(containerId, habitDataObj) {
    const container = document.getElementById(containerId);
    if(!container) return;
    container.innerHTML = "";
    
    // Construct exactly 90 matrix elements relative backwards chronology or fixed count matching index
    let referenceDate = new Date();
    for (let i = 1; i <= 90; i++) {
        let dStr = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth()+1).padStart(2, '0')}-${String(referenceDate.getDate()).padStart(2, '0')}`;
        
        let cell = document.createElement("div");
        cell.className = "matrix-cell";
        cell.innerText = i;
        
        if (habitDataObj[dStr]?.done) {
            cell.classList.add("done");
        }
        
        // Context tooltip notification configuration properties
        cell.title = `Day ${i} [${dStr}] - ${habitDataObj[dStr]?.done ? 'Completed' : 'Pending Allocation'}`;
        
        // Manual cell interaction handling simulation mechanics override values
        cell.addEventListener("click", () => {
            if(!habitDataObj[dStr]) habitDataObj[dStr] = { done: false, notes: "" };
            habitDataObj[dStr].done = !habitDataObj[dStr].done;
            commitDataToStorage();
            renderDashboard();
            setupMatrixGrids();
        });
        
        container.appendChild(cell);
        referenceDate.setDate(referenceDate.getDate() - 1);
    }
}

// Dedicated Data Save Actions for individual trackers
function saveWorkoutLog() {
    const todayStr = getTodayString();
    if(!appState.habits.workout[todayStr]) appState.habits.workout[todayStr] = { done: true, notes: "" };
    appState.habits.workout[todayStr].notes = document.getElementById("workout-notes").value;
    appState.habits.workout[todayStr].done = true;
    commitDataToStorage();
    alert("Workout Metrics Saved Successfully.");
    renderDashboard(); setupMatrixGrids();
}

function saveFaceYogaLog() {
    const todayStr = getTodayString();
    if(!appState.habits.faceYoga[todayStr]) appState.habits.faceYoga[todayStr] = { done: true, notes: "" };
    appState.habits.faceYoga[todayStr].notes = document.getElementById("face-notes").value;
    appState.habits.faceYoga[todayStr].done = true;
    commitDataToStorage();
    alert("Face Yoga Log Successfully Injected.");
    renderDashboard(); setupMatrixGrids();
}

function saveNeckLog() {
    const todayStr = getTodayString();
    if(!appState.habits.neckExercise[todayStr]) appState.habits.neckExercise[todayStr] = { done: true, notes: "" };
    appState.habits.neckExercise[todayStr].notes = document.getElementById("neck-notes").value;
    appState.habits.neckExercise[todayStr].done = true;
    commitDataToStorage();
    alert("Neck Architecture Logs Committed.");
    renderDashboard(); setupMatrixGrids();
}

function saveVideoLog() {
    const todayStr = getTodayString();
    if(!appState.habits.videoEditing[todayStr]) appState.habits.videoEditing[todayStr] = { done: true };
    
    appState.habits.videoEditing[todayStr].project = document.getElementById("vid-project").value;
    appState.habits.videoEditing[todayStr].hours = document.getElementById("vid-hours").value;
    appState.habits.videoEditing[todayStr].skill = document.getElementById("vid-skill").value;
    appState.habits.videoEditing[todayStr].notes = document.getElementById("vid-notes").value;
    appState.habits.videoEditing[todayStr].done = true;
    
    commitDataToStorage();
    alert("Video Editing Development Metric Registered.");
    renderDashboard(); setupMatrixGrids();
}

// Anthropometric Transformation Log Management Frame
function saveTransformationLog() {
    const log = {
        date: getTodayString(),
        weight: document.getElementById("trans-weight").value,
        chest: document.getElementById("trans-chest").value,
        waist: document.getElementById("trans-waist").value,
        arms: document.getElementById("trans-arms").value,
        thighs: document.getElementById("trans-thighs").value,
        neck: document.getElementById("trans-neck").value
    };
    appState.biometrics.push(log);
    commitDataToStorage();
    renderBiometrics();
    alert("Body Morphic Metrics Logged Successfully.");
}

function renderBiometrics() {
    const tbody = document.getElementById("metrics-table-body");
    if(!tbody) return;
    tbody.innerHTML = "";
    
    appState.biometrics.slice().reverse().forEach(row => {
        let tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${row.date}</td>
            <td>${row.weight || '-'}</td>
            <td>${row.chest || '-'}</td>
            <td>${row.waist || '-'}</td>
            <td>${row.arms || '-'}</td>
            <td>${row.thighs || '-'}</td>
            <td>${row.neck || '-'}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Photographic Progress Asset Architecture Storage Engine Base64 Implementation
function uploadProgressPhoto() {
    const stage = document.getElementById("photo-stage").value;
    const angle = document.getElementById("photo-angle").value;
    const fileInput = document.getElementById("photo-file-input");
    
    if(fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const base64Data = e.target.result;
            const key = `${stage}_${angle}`;
            appState.photoVault[key] = base64Data;
            commitDataToStorage();
            renderPhotoVault();
            alert("Evolution Image Securely Added To Local Storage Base.");
        };
        reader.readAsDataURL(fileInput.files[0]);
    } else {
        alert("Please browse an image asset file before uploading.");
    }
}

function renderPhotoVault() {
    const gallery = document.getElementById("photo-gallery");
    if(!gallery) return;
    gallery.innerHTML = "";
    
    const stages = ["Day 1", "Day 30", "Day 60", "Day 90"];
    const angles = ["Front", "Side", "Back"];
    
    stages.forEach(stg => {
        angles.forEach(ang => {
            const key = `${stg}_${ang}`;
            const imgData = appState.photoVault[key];
            
            let card = document.createElement("div");
            card.className = "photo-vault-card glass-card p-0";
            
            if(imgData) {
                card.innerHTML = `
                    <img src="${imgData}" alt="${key}">
                    <div class="photo-meta-title"><strong>${stg}</strong> <span>${ang} View</span></div>
                `;
            } else {
                card.innerHTML = `
                    <div class="photo-placeholder-box">
                        <i class="fa-solid fa-image-portrait" font-size:2rem; margin-bottom:0.5rem;"></i>
                        <span>No Image Logged</span>
                    </div>
                    <div class="photo-meta-title"><strong>${stg}</strong> <span>${ang} View</span></div>
                `;
            }
            gallery.appendChild(card);
        });
    });
}

// Mindset State Journal Engine Frame
function saveMoodJournal() {
    const todayStr = getTodayString();
    appState.mindset[todayStr] = {
        mood: document.getElementById("inp-mood").value,
        energy: document.getElementById("inp-energy").value,
        stress: document.getElementById("inp-stress").value,
        journal: document.getElementById("inp-journal").value,
        gratitude: document.getElementById("inp-gratitude").value,
        date: todayStr
    };
    commitDataToStorage();
    alert("Mindset Log Committed into System Space.");
    renderMindsetLogs();
}

function renderMindsetLogs() {
    const container = document.getElementById("journal-logs");
    if(!container) return;
    container.innerHTML = "";
    
    Object.keys(appState.mindset).sort((a,b) => new Date(b) - new Date(a)).forEach(key => {
        const item = appState.mindset[key];
        let block = document.createElement("div");
        block.className = "journal-item";
        block.innerHTML = `
            <div class="journal-meta">
                <strong>${key}</strong>
                <span>Mood: ${item.mood} | Energy: ${item.energy} | Stress: ${item.stress}</span>
            </div>
            <p style="font-size:0.9rem; margin-bottom:0.5rem; color:#eee;">${item.journal || ''}</p>
            <small style="color:var(--gold-primary); display:block;">Gratitude: ${item.gratitude || ''}</small>
        `;
        container.appendChild(block);
    });
}

function filterJournalLogs() {
    const q = document.getElementById("journal-search").value.toLowerCase();
    const items = document.querySelectorAll(".journal-item");
    items.forEach(item => {
        if(item.innerText.toLowerCase().includes(q)) {
            item.style.display = "block";
        } else {
            item.style.display = "none";
        }
    });
}

// Capital Flows Balance Sheet Allocation Tracking Logic
function saveFinanceTransaction() {
    const tx = {
        date: getTodayString(),
        type: document.getElementById("fin-type").value,
        amount: document.getElementById("fin-amount").value,
        desc: document.getElementById("fin-desc").value
    };
    if(!tx.amount || isNaN(tx.amount)) {
        alert("Please state a clean financial transaction entry volume amount.");
        return;
    }
    appState.capitalFlow.push(tx);
    commitDataToStorage();
    renderCapitalLogs();
    renderDashboard();
    alert("Capital Flow Allocation Event Logged.");
}

function renderCapitalLogs() {
    let incomeSum = 0, expenseSum = 0, savingsSum = 0, investSum = 0;
    const tbody = document.getElementById("finance-table-body");
    if(!tbody) return;
    tbody.innerHTML = "";
    
    appState.capitalFlow.forEach(tx => {
        if(tx.type === 'income') incomeSum += parseFloat(tx.amount);
        if(tx.type === 'expense') expenseSum += parseFloat(tx.amount);
        if(tx.type === 'savings') savingsSum += parseFloat(tx.amount);
        if(tx.type === 'investment') investSum += parseFloat(tx.amount);
    });
    
    let netSavings = incomeSum - expenseSum;
    
    document.getElementById("fin-total-income").innerText = `₹${incomeSum}`;
    document.getElementById("fin-total-expenses").innerText = `₹${expenseSum}`;
    document.getElementById("fin-net-savings").innerText = `₹${netSavings}`;
    
    appState.capitalFlow.slice().reverse().forEach(tx => {
        let tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${tx.date}</td>
            <td style="text-transform: capitalize;">${tx.type}</td>
            <td>${tx.desc}</td>
            <td style="color: ${tx.type==='income'?'#51cf66':'#ff6b6b'}">₹${tx.amount}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Strategic Goal Pillars Matrix Deployment Modules
function addNewGoal() {
    const cat = document.getElementById("goal-category").value;
    const txt = document.getElementById("goal-text").value;
    
    if(!txt) { alert("Please declare objective values."); return; }
    
    const newGoal = {
        id: Date.now(),
        category: cat,
        text: txt,
        completed: false
    };
    
    appState.goalsStack.push(newGoal);
    commitDataToStorage();
    document.getElementById("goal-text").value = "";
    renderGoalsMatrix();
}

function toggleGoalCompletion(id) {
    const idx = appState.goalsStack.findIndex(g => g.id === id);
    if(idx !== -1) {
        appState.goalsStack[idx].completed = !appState.goalsStack[idx].completed;
        commitDataToStorage();
        renderGoalsMatrix();
    }
}

function purgeGoal(id) {
    appState.goalsStack = appState.goalsStack.filter(g => g.id !== id);
    commitDataToStorage();
    renderGoalsMatrix();
}

function renderGoalsMatrix() {
    const container = document.getElementById("goals-display-container");
    if(!container) return;
    container.innerHTML = "";
    
    const pillars = ["Health", "Skill", "Financial", "Personal", "Relationship"];
    
    pillars.forEach(p => {
        let section = document.createElement("div");
        section.className = "mb-4";
        section.innerHTML = `<h4 style="border-left: 3px solid var(--gold-primary); padding-left: 0.5rem; margin-bottom:0.75rem;">${p} Vision Track</h4>`;
        
        let filtered = appState.goalsStack.filter(g => g.category === p);
        if(filtered.length === 0) {
            section.innerHTML += `<p style="font-size:0.85rem; color:#555; padding-left:0.75rem;">No target metrics registered inside this domain execution track.</p>`;
        } else {
            let ul = document.createElement("ul");
            ul.className = "clean-list";
            filtered.forEach(g => {
                let li = document.createElement("li");
                li.className = "flex-align-between";
                li.style.padding = "0.5rem 0.75rem";
                li.style.borderBottom = "1px solid #151515";
                li.style.background = "rgba(255,255,255,0.01)";
                li.innerHTML = `
                    <div style="display:flex; align-items:center; gap:0.75rem;">
                        <input type="checkbox" class="premium-checkbox" ${g.completed?'checked':''} onchange="toggleGoalCompletion(${g.id})">
                        <span style="font-size:0.95rem; text-decoration: ${g.completed?'line-through': 'none'}; color: ${g.completed?'#555':'#eee'};">${g.text}</span>
                    </div>
                    <button style="background:none; border:none; color:#ff6b6b; cursor:pointer;" onclick="purgeGoal(${g.id})"><i class="fa-solid fa-trash-can"></i></button>
                `;
                ul.appendChild(li);
            });
            section.appendChild(ul);
        }
        container.appendChild(section);
    });
}

// System Operations configuration, IO Exports & Sovereign Purging Tools
function saveSecuritySettings() {
    const pin = document.getElementById("set-pin-val").value;
    if(pin.length === 4 && !isNaN(pin)) {
        appState.settings.securityPin = pin;
        appState.settings.useSecurity = true;
        commitDataToStorage();
        alert("Sovereign Security Access Pin Configured Successfully.");
    } else if(pin.length === 0) {
        appState.settings.useSecurity = false;
        appState.settings.securityPin = "";
        commitDataToStorage();
        alert("Security Lock Interface Suspended.");
    } else {
        alert("Pin signature error. Must be exactly 4 digits numerical configuration entries.");
    }
}

function exportAppData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `onkars_life_tracker_sovereign_backup_${getTodayString()}.json`);
    dlAnchorElem.click();
}

function triggerImportClick() {
    document.getElementById("import-file-input").click();
}

function importAppData(event) {
    const input = event.target;
    if(input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function() {
            try {
                const parsed = JSON.parse(reader.result);
                if(parsed.habits && parsed.biometrics) {
                    appState = parsed;
                    commitDataToStorage();
                    alert("System Infrastructure State Database Restored Successfully. Rebooting interfaces.");
                    window.location.reload();
                } else {
                    alert("Invalid JSON format hierarchy model detected inside backup targets.");
                }
            } catch(e) { alert("Parsing engine fatal error during initialization processing parameters."); }
        };
        reader.readAsText(input.files[0]);
    }
}

function resetAppEngine() {
    if(confirm("Confirm absolute file allocation system formatting purge operations? This structural data wipe is terminal.")) {
        localStorage.removeItem(STORE_KEY);
        alert("State database cleared. Reloading empty memory map matrix.");
        window.location.reload();
    }
}
