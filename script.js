/**
 * KU CLUB HUB - LOCAL VERSION
 * This version parses data from a CSV string and uses localStorage for persistence.
 */

// Local Database Key
const STORAGE_KEY = 'ku_club_hub_local_db';
const clubs = './clubs1.csv';
const response = await fetch(clubs);
const csvText = await response.text();

// The CSV Data (Copy-pasted from your file for local parsing)
const RAW_CSV_DATA = `${csvText}`;

// Global state
let userData = null;
let KU_CLUBS_DATA = [];
let CLUB_SEARCH_TERM = '';
let KU_EVENTS_DATA = [];

// Load events from JSON
async function loadEvents() {
    try {
        const eventResponse = await fetch('./events.json');
        KU_EVENTS_DATA = await eventResponse.json();
    } catch (e) {
        console.error('Failed to load events', e);
        KU_EVENTS_DATA = [];
    }
}

/**
 * CSV PARSER
 * Handles quoted fields and commas within quotes
 */
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',');

    const result = [];
    for (let i = 1; i < lines.length; i++) {
        const row = [];
        let currentField = '';
        let inQuotes = false;
        const line = lines[i];

        for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                row.push(currentField.trim());
                currentField = '';
            } else {
                currentField += char;
            }
        }
        row.push(currentField.trim());

        if (row.length >= headers.length) {
            result.push({
                name: row[0],
                type: row[1],
                disciplines: row[2],
                contact: row[3],
                points: parseInt(row[4]) || 0,
                duration: row[5],
                website: row[6]
            });
        }
    }
    return result;
}

/**
 * DATABASE HELPERS
 */
function getDB() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : { users: {} };
}

function saveUser(user) {
    const db = getDB();
    db.users[user.username] = user;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function getUser(username) {
    const db = getDB();
    return db.users[username] || null;
}

// Custom clubs storage key
const CUSTOM_CLUBS_KEY = 'ku_custom_clubs';

function saveCustomClubs() {
    try {
        const custom = KU_CLUBS_DATA.filter(c => c._custom);
        localStorage.setItem(CUSTOM_CLUBS_KEY, JSON.stringify(custom));
    } catch (e) { console.error('Failed to save custom clubs', e); }
}

function loadCustomClubs() {
    try {
        const raw = localStorage.getItem(CUSTOM_CLUBS_KEY);
        if (!raw) return;
        const custom = JSON.parse(raw);
        if (Array.isArray(custom) && custom.length) {
            // Prepend custom clubs so they appear first
            KU_CLUBS_DATA = custom.concat(KU_CLUBS_DATA);
        }
    } catch (e) { console.error('Failed to load custom clubs', e); }
}

/**
 * SIMULATIONS
 */
function initCSSimulation() {
    const canvas = document.getElementById('cs-sim');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let arr = [5, 2, 8, 1, 9, 3];
    let sortedIndices = [];
    let comparing = [0, 1];
    let step = 0;

    function animate() {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const width = canvas.width / arr.length;
        arr.forEach((val, i) => {
            ctx.fillStyle = sortedIndices.includes(i) ? '#10b981' : comparing.includes(i) ? '#ef4444' : '#3b82f6';
            ctx.fillRect(i * width + 5, canvas.height - val * 25, width - 10, val * 25);
        });

        step = (step + 1) % 100;
        if (step % 15 === 0) {
            let swapped = false;
            for (let i = 0; i < arr.length - 1; i++) {
                if (arr[i] > arr[i + 1]) {
                    [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
                    comparing = [i, i + 1];
                    swapped = true;
                    break;
                }
            }
            if (!swapped) {
                sortedIndices = Array.from({ length: arr.length }, (_, i) => i);
                if (step > 80) arr = [5, 2, 8, 1, 9, 3], sortedIndices = [], comparing = [0, 1], step = 0;
            }
        }
        requestAnimationFrame(animate);
    }
    animate();
}

function initEESimulation() {
    const canvas = document.getElementById('ee-sim');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let phase = 0;

    function animate() {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw voltage wave
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x < canvas.width; x++) {
            const y = canvas.height / 2 + Math.sin((x + phase) * 0.05) * 40;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Draw resistor symbol
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, 100);
        ctx.lineTo(50, 100);
        for (let i = 0; i < 4; i++) {
            ctx.lineTo(55 + i * 8, 95);
            ctx.lineTo(63 + i * 8, 105);
        }
        ctx.lineTo(100, 100);
        ctx.stroke();

        // Text
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 12px Inter';
        ctx.fillText('V = 5V', 10, 30);
        ctx.fillText('R = 100Ω', 10, 50);

        phase += 2;
        requestAnimationFrame(animate);
    }
    animate();
}

function initAeroSimulation() {
    const canvas = document.getElementById('aero-sim');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let time = 0;

    function animate() {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw ground
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height - 15);
        ctx.lineTo(canvas.width, canvas.height - 15);
        ctx.stroke();

        // Rocket launch cycle
        const cycle = time % 200;
        const launchPhase = cycle < 120 ? cycle / 120 : 1 - (cycle - 120) / 80;
        const rocketY = canvas.height - 40 - launchPhase * 140;
        const rocketX = canvas.width / 2;

        // Draw launch pad
        ctx.fillStyle = '#475569';
        ctx.fillRect(rocketX - 20, canvas.height - 25, 40, 12);

        // Draw rocket flame (if launching)
        if (cycle < 120) {
            ctx.fillStyle = '#ef4444';
            const flameHeight = 20 + Math.random() * 15;
            ctx.fillRect(rocketX - 5, rocketY + 25, 10, flameHeight);

            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(rocketX - 3, rocketY + 25, 6, flameHeight * 0.6);
        }

        // Draw rocket body
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(rocketX - 8, rocketY, 16, 25);

        // Draw rocket tip
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(rocketX - 8, rocketY);
        ctx.lineTo(rocketX + 8, rocketY);
        ctx.lineTo(rocketX, rocketY - 8);
        ctx.closePath();
        ctx.fill();

        // Draw fins
        ctx.fillStyle = '#8b5cf6';
        ctx.polygon = (points) => {
            ctx.beginPath();
            ctx.moveTo(points[0][0], points[0][1]);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i][0], points[i][1]);
            }
            ctx.closePath();
            ctx.fill();
        };
        ctx.fillRect(rocketX - 10, rocketY + 15, 3, 10);
        ctx.fillRect(rocketX + 7, rocketY + 15, 3, 10);

        // Altitude text
        const altitude = Math.round(launchPhase * 200);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 12px Inter';
        ctx.fillText(`Alt: ${altitude}m`, 10, 30);
        ctx.fillText(`Vel: ${Math.round(launchPhase * 150)}m/s`, 10, 45);

        time++;
        requestAnimationFrame(animate);
    }
    animate();
}

/**
 * APP INITIALIZATION
 */
async function initApp() {
    // Parse the data first
    KU_CLUBS_DATA = parseCSV(RAW_CSV_DATA);
    // Merge any custom clubs saved locally
    loadCustomClubs();
    // Load events
    await loadEvents();

    // Check session
    const sessionUser = sessionStorage.getItem('ku_active_user');
    if (sessionUser) {
        userData = getUser(sessionUser);
    }
    updateNav();
    initChatbot();
    initSearch();
    showView('home');
}

/* Search Initialization */
function initSearch() {
    const input = document.getElementById('club-search-input');
    const clearBtn = document.getElementById('club-search-clear');
    if (!input) return;

    input.addEventListener('input', (e) => {
        const v = e.target.value.trim();
        CLUB_SEARCH_TERM = v;
        if (v) clearBtn?.classList.remove('hidden');
        else clearBtn?.classList.add('hidden');
        // If user is not on clubs view, navigate there
        const isClubsView = document.getElementById('main-content')?.querySelector('.text-center');
        showView('clubs');
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            input.value = '';
            CLUB_SEARCH_TERM = '';
            clearBtn?.classList.add('hidden');
            showView('clubs');
        }
    });

    clearBtn?.addEventListener('click', () => {
        input.value = '';
        CLUB_SEARCH_TERM = '';
        clearBtn.classList.add('hidden');
        showView('clubs');
    });
}

/**
 * ROUTING
 */
window.showView = async (view) => {
    if (view === 'home') renderHome();
    else if (view === 'login') renderAuth('login');
    else if (view === 'register') renderAuth('register');
    else if (view === 'clubs') renderClubs();
};

function updateNav() {
    const nav = document.getElementById('nav-items');
    const isLoggedIn = !!userData;
    nav.innerHTML = `
        <a href="#" onclick="showView('home')" class="nav-link">Home</a>
        ${isLoggedIn ? `
            <a href="#" onclick="showView('clubs')" class="nav-link">Explore Hub</a>
            <div class="flex items-center space-x-4 ml-6 bg-white/5 border border-white/10 pl-4 pr-2 py-1.5 rounded-2xl">
                <div class="flex flex-col items-end">
                    <span class="text-xs font-bold text-white leading-none">${userData.username}</span>
                    <span class="text-[9px] text-blue-400 uppercase font-black">Local Member</span>
                </div>
                <button onclick="handleLogout()" class="bg-red-500/10 hover:bg-red-500/20 text-red-400 p-2 rounded-xl transition-colors">
                    <i class="fas fa-sign-out-alt"></i>
                </button>
            </div>
        ` : `
            <a href="#" onclick="showView('login')" class="nav-link">Login</a>
            <button onclick="showView('register')" class="btn-gradient px-7 py-2.5 rounded-2xl text-sm font-bold shadow-xl">Get Started</button>
        `}
    `;
}

/**
 * UI RENDERING
 */
function renderHome() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
        <div class="grid lg:grid-cols-2 gap-16 items-center py-10">
            <div class="space-y-8">
                <h1 class="text-7xl font-black tracking-tight leading-[1.05]">
                    Explore KU<br><span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">Engineering Hub.</span>
                </h1>
                <p class="text-slate-400 text-xl leading-relaxed max-w-lg">
                    Explore all engineering organizations and manage your memberships locally.
                </p>
                <button onclick="showView('clubs')" class="btn-gradient px-10 py-5 rounded-3xl font-black text-lg shadow-2xl">Browse Directory</button>
                <div class="glass rounded-[3rem] p-10 border-white/5 mt-4">
                    <h3 class="text-2xl font-bold mb-8 flex items-center gap-2"><i class="fas fa-chart-pie text-blue-500"></i> Total Groups</h3>
                    <div class="space-y-4">
                        <div class="bg-white/5 p-5 rounded-3xl border border-white/5">
                            <div class="font-bold text-lg">${KU_CLUBS_DATA.length} Total Groups</div>
                            <div class="text-xs text-slate-500 uppercase font-black">Dynamically Parsed</div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="events-widget glass rounded-[3rem] p-10 border-white/5 h-fit">
                <h3 class="text-2xl font-bold mb-8 flex items-center gap-2"><i class="fas fa-calendar-alt text-amber-400"></i> Upcoming Events</h3>
                <div class="events-list space-y-4 max-h-96 overflow-y-auto">
                    ${KU_EVENTS_DATA.length > 0 ? KU_EVENTS_DATA.map((event, index) => `
                        <div class="event-card glass-light p-4 rounded-2xl border border-white/5 cursor-pointer hover:border-amber-400/50 hover:bg-white/8 transition-all group" onclick="showEventDetails(${index})">
                            <div class="flex items-start gap-3">
                                <div class="flex-shrink-0 text-amber-400 mt-1">
                                    <i class="fas ${event.icon}"></i>
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div class="font-bold text-sm group-hover:text-amber-300 transition-colors truncate">${event.title}</div>
                                    <div class="text-xs text-slate-400 mt-1">${event.date}</div>
                                    <div class="text-xs text-slate-500 mt-0.5">${event.club}</div>
                                </div>
                                <div class="flex-shrink-0 text-slate-600 group-hover:text-amber-400 transition-colors">
                                    <i class="fas fa-arrow-right text-xs"></i>
                                </div>
                            </div>
                        </div>
                    `).join('') : '<div class="text-slate-400 text-sm text-center py-8">No upcoming events</div>'}
                </div>
            </div>
        </div>

        <div class="mt-20 pt-16 border-t border-white/10">
            <div class="grid md:grid-cols-3 gap-8">
                <div class="glass rounded-[2.5rem] p-8 border-white/10">
                    <h3 class="text-2xl font-black mb-3 text-blue-400">Computer Science</h3>
                    <p class="text-slate-400 text-xs mb-4">Bubble Sort Animation</p>
                    <canvas id="cs-sim" width="300" height="200" class="w-full rounded-xl bg-slate-900/50"></canvas>
                </div>

                <div class="glass rounded-[2.5rem] p-8 border-white/10">
                    <h3 class="text-2xl font-black mb-3 text-purple-400">Electrical Engineering</h3>
                    <p class="text-slate-400 text-xs mb-4">Circuit Simulation</p>
                    <canvas id="ee-sim" width="300" height="200" class="w-full rounded-xl bg-slate-900/50"></canvas>
                </div>

                <div class="glass rounded-[2.5rem] p-8 border-white/10">
                    <h3 class="text-2xl font-black mb-3 text-cyan-400">Aerospace Engineering</h3>
                    <p class="text-slate-400 text-xs mb-4">Projectile Motion</p>
                    <canvas id="aero-sim" width="300" height="200" class="w-full rounded-xl bg-slate-900/50"></canvas>
                </div>
            </div>
        </div>
    `;

    // Initialize simulations after rendering
    setTimeout(() => {
        initCSSimulation();
        initEESimulation();
        initAeroSimulation();
    }, 0);
}

async function renderClubs() {
    const main = document.getElementById('main-content');
    // Apply search filter
    const term = CLUB_SEARCH_TERM?.toLowerCase()?.trim();
    const filtered = term ? KU_CLUBS_DATA.filter((club) => {
        return [club.name, club.type, club.disciplines, club.contact, club.website]
            .join(' ').toLowerCase().includes(term);
    }) : KU_CLUBS_DATA;

    main.innerHTML = `
        <div class="text-center mb-6">
            <h2 class="text-5xl font-black mb-4">Engineering Directory</h2>
            <p class="text-slate-400">Click any card to see full membership and contact details.</p>
            ${userData ? `<div class="mt-6"><button onclick="showAddClubForm()" class="btn-gradient px-6 py-3 rounded-2xl font-black text-sm shadow-xl">Add Club</button></div>` : ''}
        </div>
        ${filtered.length === 0 ? `
            <div class="py-20 text-center">
                <div class="text-xl font-bold">No clubs found for "${CLUB_SEARCH_TERM}"</div>
                <div class="text-slate-400 mt-2">Try a different search term.</div>
            </div>
        ` : `
            <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                ${filtered.map((club, index) => {
        const isMember = userData?.joinedClubs?.includes(club.name);
        return `
                    <div class="club-card glass p-8 rounded-[2.5rem] border-white/10 flex flex-col justify-between cursor-pointer group" onclick="showClubDetails(${KU_CLUBS_DATA.indexOf(club)})">
                        <div>
                            <div class="flex justify-between items-start mb-4">
                                <span class="bg-blue-500/10 text-blue-400 text-[10px] font-black px-3 py-1 rounded-full border border-blue-500/10 uppercase tracking-widest">${club.type}</span>
                                <span class="text-slate-600 group-hover:text-blue-400 transition-colors"><i class="fas fa-info-circle"></i></span>
                            </div>
                            <h3 class="text-xl font-bold mb-2 group-hover:text-blue-400 transition-colors">${club.name}</h3>
                            <p class="text-xs text-slate-400 font-medium mb-4 line-clamp-2">${club.disciplines}</p>
                        </div>
                        <div class="mt-4 pt-4 border-t border-white/5 flex justify-between items-center">
                            <div class="text-[10px] text-slate-500 uppercase font-black tracking-widest">${club.duration}</div>
                            <div class="text-blue-400 font-bold">${club.points} Pts</div>
                        </div>
                    </div>
                `}).join('')}
            </div>
        `}
    `;
}

window.showClubDetails = (index) => {
    const club = KU_CLUBS_DATA[index];
    const isMember = userData?.joinedClubs?.includes(club.name);
    const isAdmin = userData?.username === 'administrator';
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md';
    modal.innerHTML = `
        <div class="glass p-10 rounded-[3rem] w-full max-w-2xl border-white/10 animate-slide-up shadow-2xl">
            <div class="flex justify-between items-start mb-8">
                <div>
                    <span class="text-[10px] font-black uppercase text-blue-400 tracking-[0.2em] mb-2 block">${club.type}</span>
                    <h2 class="text-4xl font-black">${club.name}</h2>
                </div>
                <button onclick="this.closest('.fixed').remove()" class="text-slate-500 hover:text-white transition-colors text-2xl">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="grid grid-cols-2 gap-8 mb-8">
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Disciplines</div>
                    <div class="text-sm font-medium leading-relaxed text-slate-300">${club.disciplines}</div>
                </div>
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Contact</div>
                    <div class="text-sm font-bold text-blue-400">${club.contact}</div>
                </div>
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Duration</div>
                    <div class="text-sm font-medium text-slate-300">${club.duration}</div>
                </div>
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Website</div>
                    <a href="${club.website.startsWith('http') ? club.website : 'http://' + club.website}" target="_blank" class="block">
                    <div class="text-sm font-bold text-blue-400">${club.website}</div>
                    </a>
                </div>
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Points</div>
                    <div class="text-lg font-black text-white">${club.points}</div>
                </div>
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Member</div>
                    <div class="text-sm font-medium text-slate-300">${isMember ? 'You are a member!' : 'You are not a member!'}</div>
                </div>
            </div>

            <div class="flex gap-4">
                <button onclick="handleJoin('${club.name}')" class="btn-gradient flex-1 py-4 rounded-2xl font-black uppercase tracking-widest shadow-xl">
                    ${isMember ? 'Leave Group' : 'Join Group'}
                </button>
                ${isAdmin ? `
                    <button onclick="handleEditClub(${index})" class="flex-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 py-4 rounded-2xl font-black uppercase tracking-widest border border-amber-500/30 transition-colors shadow-xl">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button onclick="handleDeleteClub(${index}, '${club.name}')" class="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 py-4 rounded-2xl font-black uppercase tracking-widest border border-red-500/30 transition-colors shadow-xl">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    document.body.appendChild(modal);
};

window.showEventDetails = (index) => {
    const event = KU_EVENTS_DATA[index];
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md';
    modal.innerHTML = `
        <div class="glass p-10 rounded-[3rem] w-full max-w-2xl border-white/10 animate-slide-up shadow-2xl">
            <div class="flex justify-between items-start mb-8">
                <div>
                    <div class="inline-flex items-center gap-3 mb-4">
                        <div class="text-3xl text-amber-400">
                            <i class="fas ${event.icon}"></i>
                        </div>
                        <span class="text-[10px] font-black uppercase text-amber-400 tracking-[0.2em]">${event.club}</span>
                    </div>
                    <h2 class="text-4xl font-black">${event.title}</h2>
                </div>
                <button onclick="this.closest('.fixed').remove()" class="text-slate-500 hover:text-white transition-colors text-2xl">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="grid grid-cols-2 gap-8 mb-8">
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Date</div>
                    <div class="text-sm font-medium text-slate-300 flex items-center gap-2">
                        <i class="fas fa-calendar text-amber-400"></i> ${event.date}
                    </div>
                </div>
                <div class="space-y-1">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Time</div>
                    <div class="text-sm font-medium text-slate-300 flex items-center gap-2">
                        <i class="fas fa-clock text-amber-400"></i> ${event.time}
                    </div>
                </div>
            </div>

            <div class="space-y-4 mb-8">
                <div class="space-y-2">
                    <div class="text-[10px] uppercase text-slate-500 font-black tracking-widest">Description</div>
                    <div class="text-sm leading-relaxed text-slate-300 bg-white/5 p-4 rounded-2xl border border-white/5">
                        ${event.description}
                    </div>
                </div>
            </div>

            <div class="flex gap-4">
                <button onclick="handleEventRegister('${event.title}')" class="btn-gradient flex-1 py-4 rounded-2xl font-black uppercase tracking-widest shadow-xl flex items-center justify-center gap-2">
                    <i class="fas fa-check-circle"></i> Register
                </button>
                <button onclick="this.closest('.fixed').remove()" class="flex-1 bg-slate-700/20 hover:bg-slate-700/40 text-slate-300 py-4 rounded-2xl font-black uppercase tracking-widest border border-slate-600/30 transition-colors shadow-xl">
                    Close
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
};

function handleEventRegister(eventTitle) {
    if (!userData) {
        showToast('Please log in to register for events', 'warning');
        showView('login');
        return;
    }
    showToast(`You've successfully registered for ${eventTitle}!`, 'success');
    document.querySelector('.fixed')?.remove();
}

function renderAuth(type) {
    const isLogin = type === 'login';
    const main = document.getElementById('main-content');
    main.innerHTML = `
        <div class="flex justify-center py-10">
            <div class="glass p-12 rounded-[2.5rem] w-full max-w-md shadow-2xl border-white/10">
                <h2 class="text-4xl font-black mb-10 text-center">${isLogin ? 'Sign In' : 'Create Account'}</h2>
                <form id="auth-form" class="space-y-5">
                    <input type="text" id="username" required class="w-full rounded-2xl px-5 py-4 outline-none" placeholder="Username">
                    ${!isLogin ? `<input type="email" id="email" required class="w-full rounded-2xl px-5 py-4 outline-none" placeholder="KU Email">` : ''}
                    <input type="password" id="password" required class="w-full rounded-2xl px-5 py-4 outline-none" placeholder="Password">
                    <button type="submit" class="btn-gradient w-full py-5 rounded-2xl font-black text-lg mt-4 uppercase tracking-widest">
                        ${isLogin ? 'Login' : 'Join Hub'}
                    </button>
                </form>
                <p class="mt-8 text-center text-sm">
                    <a href="#" onclick="showView('${isLogin ? 'register' : 'login'}')" class="text-blue-400 font-bold hover:underline">
                        ${isLogin ? "Don't have an account? Sign Up" : "Already have an account? Login"}
                    </a>
                </p>
            </div>
        </div>
    `;

    document.getElementById('auth-form').onsubmit = (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        if (isLogin) {
            const user = getUser(username);
            if (user && user.password === password) {
                userData = user;
                sessionStorage.setItem('ku_active_user', username);
                showToast(`Welcome back, ${username}!`, 'success');
                updateNav(); showView('home');
            } else {
                showToast("Invalid username or password", "error");
            }
        } else {
            if (getUser(username)) {
                showToast("Username already exists", "error");
            } else {
                const newUser = {
                    username,
                    email: document.getElementById('email').value,
                    password,
                    joinedClubs: []
                };
                saveUser(newUser);
                userData = newUser;
                sessionStorage.setItem('ku_active_user', username);
                showToast("Account created successfully!", "success");
                updateNav(); showView('home');
            }
        }
    };
}

/**
 * ACTIONS
 */
window.handleJoin = (clubName) => {
    if (!userData) {
        showToast("Please login first", "error");
        showView('login');
        return;
    }

    const index = userData.joinedClubs.indexOf(clubName);
    if (index > -1) {
        userData.joinedClubs.splice(index, 1);
        showToast("Left group", "info");
    } else {
        userData.joinedClubs.push(clubName);
        showToast("Joined group!", "success");
    }

    saveUser(userData);
    document.querySelector('.fixed')?.remove();
    renderClubs();
};

window.handleLogout = () => {
    userData = null;
    sessionStorage.removeItem('ku_active_user');
    updateNav();
    showView('home');
};

window.handleEditClub = (index) => {
    const club = KU_CLUBS_DATA[index];
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md';
    modal.innerHTML = `
        <div class="glass p-10 rounded-[3rem] w-full max-w-2xl border-white/10 shadow-2xl">
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-2xl font-black">Edit Club: ${club.name}</h3>
                <button id="edit-club-close" class="text-slate-500 hover:text-white transition-colors text-2xl">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <form id="edit-club-form" class="grid grid-cols-2 gap-4">
                <input required id="edit-club-name" placeholder="Club name" value="${club.name}" class="col-span-2 rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-white" />
                <input id="edit-club-type" placeholder="Type (e.g., Society)" value="${club.type}" class="rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-white" />
                <input id="edit-club-duration" placeholder="Duration" value="${club.duration}" class="rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-white" />
                <input id="edit-club-disciplines" placeholder="Disciplines" value="${club.disciplines}" class="col-span-2 rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-white" />
                <input id="edit-club-contact" placeholder="Contact (email/phone)" value="${club.contact}" class="rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-white" />
                <input id="edit-club-website" placeholder="Website" value="${club.website}" class="rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-white" />
                <input id="edit-club-points" type="number" placeholder="Points" value="${club.points}" class="rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-white" />
                <div class="col-span-2 flex justify-end items-center space-x-3 mt-2">
                    <button type="button" id="edit-club-cancel" class="px-6 py-3 rounded-2xl border border-white/10 hover:bg-white/5 transition-colors font-black">Cancel</button>
                    <button type="submit" class="btn-gradient px-6 py-3 rounded-2xl font-black">Save Changes</button>
                </div>
            </form>
        </div>
    `;

    document.body.appendChild(modal);

    const close = () => {
        modal.remove();
        // Reopen club details
        showClubDetails(index);
    };
    document.getElementById('edit-club-close').addEventListener('click', close);
    document.getElementById('edit-club-cancel').addEventListener('click', close);

    document.getElementById('edit-club-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const oldName = club.name;
        club.name = document.getElementById('edit-club-name').value.trim() || oldName;
        club.type = document.getElementById('edit-club-type').value.trim() || 'Other';
        club.disciplines = document.getElementById('edit-club-disciplines').value.trim() || '';
        club.contact = document.getElementById('edit-club-contact').value.trim() || '';
        club.points = parseInt(document.getElementById('edit-club-points').value, 10) || 0;
        club.duration = document.getElementById('edit-club-duration').value.trim() || '';
        club.website = document.getElementById('edit-club-website').value.trim() || '';

        // Update custom clubs storage if it's a custom club
        if (club._custom) {
            saveCustomClubs();
        }

        showToast('Club updated successfully', 'success');
        modal.remove();
        renderClubs();
    });
};

window.handleDeleteClub = (index, clubName) => {
    if (confirm(`Are you sure you want to delete "${clubName}"? This action cannot be undone.`)) {
        KU_CLUBS_DATA.splice(index, 1);

        // Update custom clubs storage
        saveCustomClubs();

        showToast(`${clubName} deleted successfully`, 'success');
        document.querySelector('.fixed')?.remove();
        renderClubs();
    }
};

function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `fixed bottom-10 right-10 px-8 py-4 rounded-3xl glass border border-white/10 z-[200] animate-slide-up font-bold text-sm ${type === 'error' ? 'text-red-400' : 'text-blue-400'}`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

/* Gemini Chatbot JS (dummy responses) */
function initChatbot() {
    const toggle = document.getElementById('chatbot-toggle');
    const widget = document.getElementById('chatbot-widget');
    const closeBtn = document.getElementById('chatbot-close');
    const sendBtn = document.getElementById('chatbot-send');
    const input = document.getElementById('chatbot-input');

    if (!toggle || !widget) return;

    toggle.addEventListener('click', () => {
        widget.classList.toggle('hidden');
    });

    closeBtn?.addEventListener('click', () => {
        widget.classList.add('hidden');
    });

    sendBtn?.addEventListener('click', () => {
        const text = input.value.trim();
        if (!text) return;
        appendMessage('user', text);
        input.value = '';
        botReply(text);
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendBtn.click();
        }
    });
}

function appendMessage(who, text, { loading } = {}) {
    const container = document.getElementById('chatbot-messages');
    if (!container) return;
    const wrap = document.createElement('div');
    wrap.className = 'chatbot-message ' + (who === 'user' ? 'user' : 'bot') + (loading ? ' loading' : '');
    const content = document.createElement('div');
    content.className = 'chatbot-message-content';
    if (loading) {
        content.innerHTML = `<div class="typing-indicator"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>`;
    } else {
        content.textContent = text;
    }
    wrap.appendChild(content);
    container.appendChild(wrap);
    container.scrollTop = container.scrollHeight;
    return wrap;
}

function botReply(userText) {
    // const ai = new GoogleGenAI({});

    const container = document.getElementById('chatbot-messages');
    if (!container) return;
    // show typing indicator
    const loadingEl = appendMessage('bot', '', { loading: true });

    // fake processing delay
    setTimeout(() => {
        loadingEl.remove();
        // simple dummy reply echoing user text
        const reply = `Gemini: I received your message — "${userText}"`;
        appendMessage('bot', reply);
    }, 800 + Math.random() * 800);
}

function showAddClubForm() {
    // modal container
    const placeholder = document.getElementById('add-club-modal-placeholder');
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md';
    modal.innerHTML = `
        <div class="glass p-8 rounded-3xl w-full max-w-2xl border-white/10">
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-2xl font-black">Add a new club</h3>
                <button id="add-club-close" class="text-slate-400 hover:text-white"><i class="fas fa-times"></i></button>
            </div>
            <form id="add-club-form" class="grid grid-cols-2 gap-4">
                <input required id="add-club-name" placeholder="Club name" class="col-span-2 rounded-2xl px-4 py-3" />
                <input id="add-club-type" placeholder="Type (e.g., Society)" class="rounded-2xl px-4 py-3" />
                <input id="add-club-duration" placeholder="Duration" class="rounded-2xl px-4 py-3" />
                <input id="add-club-disciplines" placeholder="Disciplines" class="col-span-2 rounded-2xl px-4 py-3" />
                <input id="add-club-contact" placeholder="Contact (email/phone)" class="rounded-2xl px-4 py-3" />
                <input id="add-club-website" placeholder="Website" class="rounded-2xl px-4 py-3" />
                <input id="add-club-points" type="number" placeholder="Points" class="rounded-2xl px-4 py-3" />
                <div class="col-span-2 flex justify-end items-center space-x-3 mt-2">
                    <button type="button" id="add-club-cancel" class="px-6 py-3 rounded-2xl border border-white/10">Cancel</button>
                    <button type="submit" class="btn-gradient px-6 py-3 rounded-2xl font-black">Add Club</button>
                </div>
            </form>
        </div>
    `;

    placeholder.appendChild(modal);

    const close = () => { modal.remove(); };
    document.getElementById('add-club-close').addEventListener('click', close);
    document.getElementById('add-club-cancel').addEventListener('click', close);

    document.getElementById('add-club-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('add-club-name').value.trim();
        if (!name) return showToast('Club name is required', 'error');
        const newClub = {
            name,
            type: document.getElementById('add-club-type').value.trim() || 'Other',
            disciplines: document.getElementById('add-club-disciplines').value.trim() || '',
            contact: document.getElementById('add-club-contact').value.trim() || '',
            points: parseInt(document.getElementById('add-club-points').value, 10) || 0,
            duration: document.getElementById('add-club-duration').value.trim() || '',
            website: document.getElementById('add-club-website').value.trim() || ''
        };
        // mark as custom
        newClub._custom = true;
        // add to data and persist
        KU_CLUBS_DATA.unshift(newClub);
        saveCustomClubs();
        showToast('Club added successfully', 'success');
        close();
        renderClubs();
    });
}

// expose to global so the inline onclick can call it (module scripts are not global)
window.showAddClubForm = showAddClubForm;

window.onload = initApp;