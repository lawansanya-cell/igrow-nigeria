import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    serverTimestamp,
    doc,
    setDoc,
    getDoc,
    query,
    where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================
// FIREBASE CONFIG
// ==========================
const firebaseConfig = {
  apiKey: "AIzaSyDvzRKSK4ApVZpABYzs-11IJXXvc_DoOLw",
  authDomain: "igrow-nigeria.firebaseapp.com",
  projectId: "igrow-nigeria",
  storageBucket: "igrow-nigeria.firebasestorage.app",
  messagingSenderId: "516409086141",
  appId: "1:516409086141:web:82ef00da89c1041f7e27d4",
  measurementId: "G-1HECV7B83Q"
};

// ==========================
// IMGBB CONFIG (YOUR KEY)
// ==========================
const IMGBB_API_KEY = "3dcde3040d69add292e0571a9afbb82d";

const DEFAULT_CROP_IMAGE = "https://images.unsplash.com/photo-1551754655-cd27e38d2076?q=80&w=100";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ==========================
// STATE
// ==========================
let currentUser = null;
let activeListing = null;
let activeChatId = null;
let activeChatOtherName = "";
let activeChatNames = {};
let unsubscribeChat = null;
let unsubscribeMyChats = null;

// ==========================
// DOM ELEMENTS
// ==========================
const navItems = document.querySelectorAll('.nav-item');
const homeSection = document.getElementById('home-section');
const marketSection = document.querySelector('.marketplace-section');
const calendarSection = document.getElementById('calendar-section');
const openCalendarBtn = document.getElementById('open-calendar-btn');

const chatsBtn = document.getElementById('chats-btn');
const chatsModal = document.getElementById('chats-modal');
const closeChats = document.getElementById('close-chats');
const chatsList = document.getElementById('chats-list');

const registerBtn = document.getElementById('register-btn');
const registerModal = document.getElementById('register-modal');
const closeRegister = document.getElementById('close-register');
const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');
const authTitle = document.getElementById('auth-title');
const toggleAuthMode = document.getElementById('toggle-auth-mode');
const toggleAuthMode2 = document.getElementById('toggle-auth-mode-2');

const marketList = document.getElementById('market-list');
const peopleList = document.getElementById('people-list');
const addListingBtn = document.getElementById('add-listing-btn');
const listingModal = document.getElementById('listing-modal');
const closeListing = document.getElementById('close-listing');
const listingForm = document.getElementById('listing-form');
const listImageInput = document.getElementById('list-image');
const listImagePreview = document.getElementById('list-image-preview');
const postListingBtn = document.getElementById('post-listing-btn');
const searchInput = document.getElementById('search-input');
const locationFilter = document.getElementById('location-filter');

const modal = document.getElementById('crop-modal');
const modalImage = document.getElementById('modal-image');
const modalTitle = document.getElementById('modal-title');
const modalDetails = document.getElementById('modal-details');
const modalContact = document.getElementById('modal-contact');
const closeModalBtn = document.getElementById('close-modal');
const closeModalBottom = document.getElementById('close-modal-bottom');
const chatBtn = document.getElementById('chat-btn');

const chatModal = document.getElementById('chat-modal');
const chatTitle = document.getElementById('chat-title');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const closeChat = document.getElementById('close-chat');

const cityBtn = document.getElementById('city-btn');
const adviceBox = document.getElementById('advice-box');
const adviceText = document.getElementById('advice-text');
const calendarContent = document.getElementById('calendar-content');

// ==========================
// 1. TAB SWITCHING
// ==========================
function switchTab(target) {
    navItems.forEach(nav => {
        const navTarget = nav.getAttribute('data-target');
        navTarget === target ? nav.classList.add('active') : nav.classList.remove('active');
    });
    homeSection.style.display = 'none';
    marketSection.style.display = 'none';
    calendarSection.style.display = 'none';

    if (target === 'home') {
        homeSection.style.display = 'block';
        marketSection.style.display = 'block';
    } else if (target === 'market') {
        marketSection.style.display = 'block';
    } else if (target === 'calendar') {
        calendarSection.style.display = 'block';
    }
}

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        switchTab(item.getAttribute('data-target'));
    });
});

openCalendarBtn.addEventListener('click', () => switchTab('calendar'));

// ==========================
// 2. AUTHENTICATION
// ==========================
function setAuthMode(mode) {
    if (mode === 'login') {
        authTitle.innerText = 'Log In';
        registerForm.style.display = 'none';
        loginForm.style.display = 'flex';
    } else {
        authTitle.innerText = 'Register';
        registerForm.style.display = 'flex';
        loginForm.style.display = 'none';
    }
}

toggleAuthMode.addEventListener('click', () => setAuthMode('login'));
toggleAuthMode2.addEventListener('click', () => setAuthMode('register'));

function updateRegisterButton() {
    if (currentUser) {
        registerBtn.innerText = `👤 ${currentUser.name.split(' ')[0]} (${currentUser.role})`;
    } else {
        registerBtn.innerText = '👤 Register';
    }
}

registerBtn.addEventListener('click', async () => {
    if (currentUser) {
        if (confirm(`Logged in as ${currentUser.name}. Log out?`)) {
            await signOut(auth);
        }
        return;
    }
    setAuthMode('register');
    registerModal.style.display = 'flex';
});

closeRegister.addEventListener('click', () => registerModal.style.display = 'none');

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const location = document.getElementById('reg-location').value.trim();
    const role = document.getElementById('reg-role').value;

    try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'users', cred.user.uid), {
            name, phone, email, location, role,
            createdAt: serverTimestamp()
        });
        registerModal.style.display = 'none';
        registerForm.reset();
        alert('Registration successful!');
    } catch (err) {
        if (err.code === 'auth/email-already-in-use') {
            alert('This email is already registered. Please log in instead.');
        } else {
            alert('Registration error: ' + err.message);
        }
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
        registerModal.style.display = 'none';
        loginForm.reset();
    } catch (err) {
        alert('Login error: ' + err.message);
    }
});

onAuthStateChanged(auth, async (user) => {
    if (user) {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
            currentUser = { uid: user.uid, ...snap.data() };
        } else {
            currentUser = { uid: user.uid, name: user.email, role: 'buyer', phone: '', email: user.email, location: '' };
        }
        listenToMyChats();
    } else {
        currentUser = null;
        if (unsubscribeMyChats) {
            unsubscribeMyChats();
            unsubscribeMyChats = null;
        }
        chatsList.innerHTML = '';
    }
    updateRegisterButton();
});

// ==========================
// 3. REAL-TIME USERS DIRECTORY
// ==========================
function renderPeople(users) {
    peopleList.innerHTML = '';
    if (users.length === 0) {
        peopleList.innerHTML = '<p style="text-align:center; color:#888; font-size:13px;">No registered farmers or buyers yet.</p>';
        return;
    }
    users.forEach(user => {
        const div = document.createElement('div');
        div.className = 'market-item';
        const roleLabel = user.role === 'seller' ? '🌾 Farmer / Seller' : '🛒 Buyer';
        div.innerHTML = `
            <img src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png" alt="user">
            <div class="item-details">
                <h3>${user.name}</h3>
                <p>${user.location} · ${roleLabel}</p>
            </div>
            <div class="item-price">
                <h3>View</h3>
                <p>contact ➔</p>
            </div>
        `;
        div.addEventListener('click', () => openCropModal({
            id: 'user-' + user.uid,
            crop: user.name,
            location: `${user.location} · ${roleLabel}`,
            price: '',
            unit: '',
            phone: user.phone,
            email: user.email,
            seller: user.name,
            ownerId: user.uid,
            imageUrl: ''
        }));
        peopleList.appendChild(div);
    });
}

onSnapshot(collection(db, 'users'), (snapshot) => {
    const users = [];
    snapshot.forEach(doc => users.push({ uid: doc.id, ...doc.data() }));
    renderPeople(users);
    updateLocationFilter(users);
});

// ==========================
// 4. REAL-TIME LISTINGS + IMAGE UPLOAD (ImgBB)
// ==========================
let allListings = [];
let allUsers = [];

function updateLocationFilter(users = allUsers) {
    allUsers = users;
    const cities = [...new Set([
        ...allListings.map(l => l.city || l.location.split('·')[0].trim()),
        ...users.map(u => u.location)
    ])].filter(Boolean).sort();

    const current = locationFilter.value;
    locationFilter.innerHTML = '<option value="all">All locations</option>';
    cities.forEach(city => {
        const opt = document.createElement('option');
        opt.value = city;
        opt.textContent = city;
        locationFilter.appendChild(opt);
    });
    if ([...locationFilter.options].some(o => o.value === current)) {
        locationFilter.value = current;
    }
}

function renderListings() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedCity = locationFilter.value;

    const filtered = allListings.filter(l => {
        const matchesSearch = (l.crop || '').toLowerCase().includes(searchTerm);
        const city = l.city || l.location.split('·')[0].trim();
        const matchesCity = selectedCity === 'all' || city === selectedCity;
        return matchesSearch && matchesCity;
    });

    marketList.innerHTML = '';
    if (filtered.length === 0) {
        marketList.innerHTML = '<p style="text-align:center; color:#888; font-size:13px;">No listings found.</p>';
        return;
    }

    filtered.forEach(listing => {
        const div = document.createElement('div');
        div.className = 'market-item';
        div.innerHTML = `
            <img src="${listing.imageUrl || DEFAULT_CROP_IMAGE}" alt="${listing.crop}">
            <div class="item-details">
                <h3>${listing.crop}</h3>
                <p>${listing.location}</p>
            </div>
            <div class="item-price">
                <h3>${listing.price}</h3>
                <p>${listing.unit}</p>
            </div>
        `;
        div.addEventListener('click', () => openCropModal(listing));
        marketList.appendChild(div);
    });
}

onSnapshot(collection(db, 'listings'), (snapshot) => {
    allListings = [];
    snapshot.forEach(doc => allListings.push({ id: doc.id, ...doc.data() }));
    renderListings();
    updateLocationFilter();
});

searchInput.addEventListener('input', renderListings);
locationFilter.addEventListener('change', renderListings);

listImageInput.addEventListener('change', () => {
    const file = listImageInput.files[0];
    if (file) {
        listImagePreview.src = URL.createObjectURL(file);
        listImagePreview.style.display = 'block';
    } else {
        listImagePreview.style.display = 'none';
    }
});

// FIXED: ImgBB expects the form field to be named "image", not "file"
async function uploadImageToImgBB(file) {
    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: "POST",
        body: formData
    });
    const data = await res.json();
    if (!data.success) {
        throw new Error(data.error?.message || "Image upload failed");
    }
    return data.data.url;
}

addListingBtn.addEventListener('click', () => {
    if (!currentUser) {
        alert('Please register or log in first.');
        return;
    }
    if (currentUser.role !== 'seller') {
        alert('Only registered sellers can add listings.');
        return;
    }
    listingModal.style.display = 'flex';
});

closeListing.addEventListener('click', () => {
    listingModal.style.display = 'none';
    listImagePreview.style.display = 'none';
});

listingForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    postListingBtn.disabled = true;
    postListingBtn.innerText = 'Posting...';

    try {
        const city = document.getElementById('list-location').value.trim();
        let imageUrl = '';

        const file = listImageInput.files[0];
        if (file) {
            postListingBtn.innerText = 'Uploading photo...';
            imageUrl = await uploadImageToImgBB(file);
        }

        const newListing = {
            crop: document.getElementById('list-crop').value.trim(),
            location: city + ' · available',
            city: city,
            price: '₦ ' + document.getElementById('list-price').value.trim(),
            unit: document.getElementById('list-unit').value.trim(),
            phone: document.getElementById('list-phone').value.trim(),
            email: document.getElementById('list-email').value.trim(),
            seller: currentUser.name,
            ownerId: currentUser.uid,
            imageUrl: imageUrl,
            createdAt: serverTimestamp()
        };

        await addDoc(collection(db, 'listings'), newListing);
        listingModal.style.display = 'none';
        listingForm.reset();
        listImagePreview.style.display = 'none';
    } catch (err) {
        alert('Error adding listing: ' + err.message);
    } finally {
        postListingBtn.disabled = false;
        postListingBtn.innerText = 'Post Listing';
    }
});

// ==========================
// 5. CONTACT / CROP MODAL
// ==========================
function openCropModal(listing) {
    activeListing = listing;
    modalTitle.innerText = listing.crop;

    if (listing.imageUrl) {
        modalImage.src = listing.imageUrl;
        modalImage.style.display = 'block';
    } else {
        modalImage.style.display = 'none';
    }

    let details = '';
    if (listing.price) details += `${listing.price} ${listing.unit}\n`;
    details += listing.location;
    modalDetails.innerText = details;
    modalContact.innerText = `Contact: ${listing.seller}\nPhone: ${listing.phone}\nEmail: ${listing.email}`;
    modal.style.display = 'flex';
}

closeModalBtn.addEventListener('click', () => modal.style.display = 'none');
closeModalBottom.addEventListener('click', () => modal.style.display = 'none');
window.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
});

// ==========================
// 6. SHARED TWO-WAY CHAT
// ==========================
function getChatId(uid1, uid2) {
    return [uid1, uid2].sort().join('_');
}

async function openChatWith(otherUid, otherName, contextText = '') {
    if (!currentUser) {
        alert('Please register or log in first to chat.');
        return;
    }
    if (!otherUid) {
        alert('Cannot find this user.');
        return;
    }
    if (otherUid === currentUser.uid) {
        alert('This is your own account. Open 💬 Chats to see incoming messages.');
        return;
    }

    const chatId = getChatId(currentUser.uid, otherUid);

    try {
        await setDoc(doc(db, 'chats', chatId), {
            participants: [currentUser.uid, otherUid].sort(),
            names: {
                [currentUser.uid]: currentUser.name,
                [otherUid]: otherName || 'User'
            },
            updatedAt: serverTimestamp(),
            ...(contextText ? { context: contextText } : {})
        }, { merge: true });

        openChatRoom(chatId, otherName || 'User', {
            [currentUser.uid]: currentUser.name,
            [otherUid]: otherName || 'User'
        });
    } catch (err) {
        alert('Could not open chat: ' + err.message);
    }
}

function openChatRoom(chatId, otherName, names = {}) {
    modal.style.display = 'none';
    chatsModal.style.display = 'none';

    activeChatId = chatId;
    activeChatOtherName = otherName || 'User';
    activeChatNames = names || {};

    chatTitle.innerText = `Chat with ${activeChatOtherName}`;

    if (unsubscribeChat) unsubscribeChat();

    const msgsRef = collection(db, 'chats', chatId, 'messages');
    unsubscribeChat = onSnapshot(msgsRef, (snapshot) => {
        const messages = [];
        snapshot.forEach(doc => messages.push({ id: doc.id, ...doc.data() }));
        messages.sort((a, b) => {
            const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
            const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
            return ta - tb;
        });
        renderChat(messages);
    });

    chatModal.style.display = 'flex';
}

function renderChat(messages) {
    chatMessages.innerHTML = '';
    if (messages.length === 0) {
        chatMessages.innerHTML = '<p style="color:#888; font-size:12px; text-align:center;">No messages yet. Say hello!</p>';
        return;
    }
    messages.forEach(msg => {
        const isMe = msg.from === currentUser?.uid;
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble ' + (isMe ? 'me' : 'them');

        const sender = document.createElement('span');
        sender.className = 'chat-sender';
        sender.innerText = isMe ? 'You' : (activeChatNames[msg.from] || activeChatOtherName || 'User');

        const text = document.createElement('span');
        text.className = 'chat-text';
        text.innerText = msg.text;

        bubble.appendChild(sender);
        bubble.appendChild(text);
        chatMessages.appendChild(bubble);
    });
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatBtn.addEventListener('click', () => {
    if (!activeListing) return;
    if (!currentUser) {
        alert('Please register or log in first to chat.');
        return;
    }

    if (activeListing.ownerId === currentUser.uid) {
        openMyChats();
        return;
    }

    const contextText = activeListing.crop && activeListing.price
        ? `${activeListing.crop} — ${activeListing.location}`
        : '';
    openChatWith(activeListing.ownerId, activeListing.seller, contextText);
});

closeChat.addEventListener('click', () => {
    chatModal.style.display = 'none';
    if (unsubscribeChat) {
        unsubscribeChat();
        unsubscribeChat = null;
    }
});

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeChatId || !currentUser) return;
    const text = chatInput.value.trim();
    if (!text) return;

    try {
        await addDoc(collection(db, 'chats', activeChatId, 'messages'), {
            from: currentUser.uid,
            text,
            createdAt: serverTimestamp()
        });
        await setDoc(doc(db, 'chats', activeChatId), {
            lastMessage: text,
            lastSender: currentUser.uid,
            updatedAt: serverTimestamp()
        }, { merge: true });
        chatInput.value = '';
    } catch (err) {
        alert('Could not send message: ' + err.message);
    }
});

// ==========================
// 7. MY CHATS INBOX
// ==========================
function openMyChats() {
    if (!currentUser) {
        alert('Please register or log in first.');
        return;
    }
    chatsModal.style.display = 'flex';
}

chatsBtn.addEventListener('click', openMyChats);
closeChats.addEventListener('click', () => chatsModal.style.display = 'none');

function listenToMyChats() {
    if (!currentUser) return;
    if (unsubscribeMyChats) unsubscribeMyChats();

    const q = query(
        collection(db, 'chats'),
        where('participants', 'array-contains', currentUser.uid)
    );

    unsubscribeMyChats = onSnapshot(q, (snapshot) => {
        const chats = [];
        snapshot.forEach(doc => chats.push({ id: doc.id, ...doc.data() }));
        chats.sort((a, b) => {
            const ta = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
            const tb = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
            return tb - ta;
        });
        renderMyChats(chats);
    });
}

function renderMyChats(chats) {
    chatsList.innerHTML = '';
    if (chats.length === 0) {
        chatsList.innerHTML = '<p style="color:#888; font-size:13px; text-align:center;">No conversations yet.</p>';
        return;
    }
    chats.forEach(chat => {
        const otherUid = (chat.participants || []).find(uid => uid !== currentUser.uid);
        if (!otherUid) return;
        const otherName = chat.names?.[otherUid] || 'User';
        const preview = chat.lastMessage || chat.context || 'Start chatting...';

        const div = document.createElement('div');
        div.className = 'chat-list-item';
        div.innerHTML = `
            <h3>${otherName}</h3>
            <p>${preview}</p>
        `;
        div.addEventListener('click', () => {
            openChatRoom(chat.id, otherName, chat.names || {});
        });
        chatsList.appendChild(div);
    });
}

// ==========================
// 8. REGIONAL CROP RULES
// ==========================
const cropRules = [
    { name: "Maize (early)", months: { south: [2,3,4], middle: [3,4,5], north: [4,5,6] }, rainNeed: 30, note: "Plant after steady rain" },
    { name: "Maize (late)", months: { south: [7,8], middle: [7,8], north: [7] }, rainNeed: 20, note: "Short-season varieties only" },
    { name: "Groundnuts", months: { south: [3,4,5], middle: [4,5,6], north: [5,6] }, rainNeed: 25, note: "Good after maize planting" },
    { name: "Cassava", months: { south: [2,3,4,5], middle: [3,4,5], north: [4,5] }, rainNeed: 15, note: "Tolerates lighter rain" },
    { name: "Rice (upland)", months: { south: [4,5,6], middle: [5,6,7], north: [6,7] }, rainNeed: 40, note: "Needs heavy consistent rain" },
    { name: "Yam", months: { south: [2,3,4], middle: [3,4], north: [4] }, rainNeed: 25, note: "Plant at start of rains" },
    { name: "Sorghum", months: { south: [5,6], middle: [5,6,7], north: [6,7] }, rainNeed: 20, note: "Northern belt mostly" },
    { name: "Millet", months: { south: [5,6], middle: [5,6,7], north: [6,7] }, rainNeed: 20, note: "Drought-tolerant northern crop" },
    { name: "Cowpea (Beans)", months: { south: [6,7], middle: [6,7], north: [7,8] }, rainNeed: 20, note: "Late-season legume" },
    { name: "Cocoa", months: { south: [3,4,5,9,10], middle: [], north: [] }, rainNeed: 20, note: "Southern forest belt only" },
    { name: "Oil palm", months: { south: [3,4,5,9], middle: [], north: [] }, rainNeed: 20, note: "Southern rainforest belt" },
    { name: "Sesame", months: { south: [5,6], middle: [5,6,7], north: [6,7] }, rainNeed: 15, note: "Good for northern savannah" },
    { name: "Plantain", months: { south: [2,3,4,5], middle: [3,4], north: [] }, rainNeed: 20, note: "Southern humid areas" }
];

function getZone(lat) {
    if (lat < 8) return "south";
    if (lat <= 10) return "middle";
    return "north";
}

function getZoneName(zone) {
    if (zone === "south") return "Southern Nigeria (bimodal rains)";
    if (zone === "middle") return "Middle Belt (transitional)";
    return "Northern Nigeria (unimodal rains)";
}

// ==========================
// 9. PLANTING ADVISORY + CALENDAR GRID + CITY MEMORY
// ==========================
const monthShort = ['J','F','M','A','M','J','J','A','S','O','N','D'];

function buildCalendarGrid(city, zone, zoneName) {
    let html = `<div class="calendar-zone">📍 ${city} — ${zoneName}</div>`;
    html += `<div class="cal-grid">`;
    html += `<div class="cal-crop"></div>`;
    monthShort.forEach(m => html += `<div class="cal-header">${m}</div>`);

    cropRules.forEach(crop => {
        const activeMonths = crop.months[zone];
        if (activeMonths.length === 0) return;
        html += `<div class="cal-crop">${crop.name}</div>`;
        for (let i = 0; i < 12; i++) {
            const isActive = activeMonths.includes(i) ? 'active' : '';
            html += `<div class="cal-cell ${isActive}"></div>`;
        }
    });
    html += `</div>`;
    calendarContent.innerHTML = html;
}

async function loadCity(city) {
    cityBtn.innerText = `📍 ${city}`;
    adviceBox.style.display = 'block';
    adviceText.innerText = "Checking rainfall forecast...";

    try {
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&countryCode=NG`);
        const geoData = await geoRes.json();

        if (!geoData.results || geoData.results.length === 0) {
            adviceText.innerText = "City not found. Please try another Nigerian city.";
            return;
        }

        const { latitude, longitude } = geoData.results[0];
        const zone = getZone(latitude);
        const zoneName = getZoneName(zone);

        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=precipitation_sum&timezone=auto&forecast_days=7`);
        const weatherData = await weatherRes.json();

        const rainNext3Days = weatherData.daily.precipitation_sum.slice(0, 3).reduce((a, b) => a + b, 0);
        const currentMonth = new Date().getMonth();

        const suitable = cropRules.filter(c => c.months[zone].includes(currentMonth));
        const ready = suitable.filter(c => rainNext3Days >= c.rainNeed);
        const waiting = suitable.filter(c => rainNext3Days < c.rainNeed);

        let advice = `📍 ${city} — ${zoneName}\n\n`;

        if (ready.length > 0) {
            advice += `🌧️ ${rainNext3Days.toFixed(1)}mm rain expected in 3 days.\n\n✅ You can plant now:\n`;
            ready.forEach(c => advice += `• ${c.name} — ${c.note}\n`);
        }
        if (waiting.length > 0) {
            advice += `\n⏳ Wait for more rain:\n`;
            waiting.forEach(c => advice += `• ${c.name} — needs ${c.rainNeed}mm, have ${rainNext3Days.toFixed(1)}mm\n`);
        }
        if (suitable.length === 0) {
            const monthName = new Date().toLocaleString('en', { month: 'long' });
            advice += `☀️ Off-season for most rain-fed crops this month (${monthName}) in ${zoneName}.\n\n`;
            advice += `💧 What you can do now:\n`;
            advice += `• Irrigated vegetables — tomatoes, peppers, onions, leafy greens\n`;
            advice += `• Land preparation — clear, plough, and test soil\n`;
            advice += `• Dry-season maize — only with irrigation\n`;
            advice += `• Cassava — possible in southern areas with residual moisture\n\n`;
            advice += `🌱 Next main planting window: see Calendar tab`;
        }

        adviceText.innerText = advice;
        buildCalendarGrid(city, zone, zoneName);

        localStorage.setItem('igrowCity', city);
    } catch (error) {
        adviceText.innerText = "Could not fetch weather data. Check your internet connection.";
        console.error(error);
    }
}

cityBtn.addEventListener('click', () => {
    const city = prompt("Enter a Nigerian city (e.g., Lagos, Kano, Enugu):");
    if (city) loadCity(city);
});

const savedCity = localStorage.getItem('igrowCity');
if (savedCity) {
    loadCity(savedCity);
}

// ==========================
// SERVICE WORKER
// ==========================
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
}