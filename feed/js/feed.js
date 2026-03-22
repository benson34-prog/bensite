import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, doc, updateDoc, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyDLpWWkaT63uHxUCQMZBJ4LiiefAWzwVp4",
    authDomain: "benson-fx-flow.firebaseapp.com",
    projectId: "benson-fx-flow",
    storageBucket: "benson-fx-flow.firebasestorage.app",
    messagingSenderId: "374571994856",
    appId: "1:374571994856:web:79b06e1d3ebb3829f7435d"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const postsRef = collection(db, "community_posts");

let currentUser = null;

// --- 1. UI INTERACTIVITY (Hamburger & Theme) ---
document.addEventListener('DOMContentLoaded', () => {
    const menuBtn = document.getElementById('menu-toggle');
    const navLinks = document.getElementById('nav-links');
    const themeBtn = document.getElementById('theme-toggle');
    const body = document.body;

    // Hamburger Toggle
    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            menuBtn.classList.toggle('open');
        });
    }

    // Theme Toggle Persistence
    if (localStorage.getItem('fx-theme') === 'light') {
        body.classList.add('light-mode');
    }

    if (themeBtn) {
        themeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            body.classList.toggle('light-mode');
            localStorage.setItem('fx-theme', body.classList.contains('light-mode') ? 'light' : 'dark');
        });
    }
});

// --- 2. AUTHENTICATION LOGIC ---
onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) {
        document.getElementById('auth-modal').style.display = 'none';
        console.log("Logged in as:", user.displayName);
    }
});

// Toggle between Login and Signup text in Modal
window.toggleAuthMode = () => {
    const title = document.getElementById('modal-title');
    const btn = document.getElementById('auth-action-btn');
    const toggleText = document.getElementById('toggle-text');
    const nameInput = document.getElementById('user-name');

    if (title.innerText === "Join the Community") {
        title.innerText = "Welcome Back";
        btn.innerText = "Log In";
        toggleText.innerText = "Need an account? Sign Up";
        nameInput.style.display = "none";
    } else {
        title.innerText = "Join the Community";
        btn.innerText = "Sign Up & Post";
        toggleText.innerText = "Already have an account? Log In";
        nameInput.style.display = "block";
    }
};

document.getElementById('auth-action-btn').addEventListener('click', async () => {
    const email = document.getElementById('user-email').value;
    const pass = document.getElementById('user-pass').value;
    const name = document.getElementById('user-name').value;
    const isLogin = document.getElementById('modal-title').innerText === "Welcome Back";

    try {
        if (isLogin) {
            await signInWithEmailAndPassword(auth, email, pass);
        } else {
            const userCred = await createUserWithEmailAndPassword(auth, email, pass);
            await updateProfile(userCred.user, { displayName: name });
        }
        location.reload();
    } catch (e) {
        alert(e.message);
    }
});

// --- 3. FEED & POSTING LOGIC ---
document.getElementById('submit-community-post').addEventListener('click', async () => {
    if (!currentUser) {
        document.getElementById('auth-modal').style.display = 'block';
        return;
    }

    const content = document.getElementById('community-post-input').value;
    if (!content) return;

    try {
        await addDoc(postsRef, {
            text: content,
            author: currentUser.displayName || "Anonymous Trader",
            authorId: currentUser.uid,
            likes: [],
            timestamp: Date.now()
        });
        document.getElementById('community-post-input').value = "";
    } catch (e) { console.error(e); }
});

// Like Functionality
window.likePost = async (postId) => {
    if (!currentUser) {
        document.getElementById('auth-modal').style.display = 'block';
        return;
    }

    const postDocRef = doc(db, "community_posts", postId);
    // This adds your ID to the likes list (or removes it if you already liked it)
    await updateDoc(postDocRef, {
        likes: arrayUnion(currentUser.uid)
    });
};

// Delete Functionality
window.deletePost = async (postId, authorId) => {
    if (!currentUser || currentUser.uid !== authorId) return;

    if (confirm("Delete this post forever?")) {
        const { deleteDoc, doc } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
        await deleteDoc(doc(db, "community_posts", postId));
    }
};

// Real-time Rendering
onSnapshot(query(postsRef, orderBy("timestamp", "desc")), (snapshot) => {
    const feed = document.getElementById('community-feed-display');
    feed.innerHTML = "";
    
    snapshot.forEach(postDoc => {
        const post = postDoc.data();
        const postId = postDoc.id;
        const isOwner = currentUser && currentUser.uid === post.authorId;
        const hasLiked = currentUser && post.likes?.includes(currentUser.uid);

        feed.innerHTML += `
            <div class="post-box" id="post-${postId}">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div style="width:35px; height:35px; background:var(--accent-mint); border-radius:50%; display:flex; align-items:center; justify-content:center; color:var(--bg-deep); font-weight:800; font-size:0.8rem;">
                            ${post.author.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <strong style="display:block; color:var(--text-primary); font-size:0.9rem;">${post.author}</strong>
                            <small style="color:var(--text-muted); font-size:0.7rem;">${new Date(post.timestamp).toLocaleDateString()}</small>
                        </div>
                    </div>
                    ${isOwner ? `
                        <button class="interaction-btn delete-btn" onclick="deletePost('${postId}', '${post.authorId}')">
                            <span class="material-symbols-rounded">delete</span>
                        </button>
                    ` : ''}
                </div>

                <p style="font-size:1rem; line-height:1.5; color:var(--text-secondary); margin-bottom:15px;">${post.text}</p>
                
                <div class="interaction-bar">
                    <button class="interaction-btn" onclick="likePost('${postId}')" style="color: ${hasLiked ? 'var(--accent-mint)' : 'inherit'}">
                        <span class="material-symbols-rounded" style="${hasLiked ? 'font-fill: 1' : ''}">thumb_up</span>
                        <span>${post.likes ? post.likes.length : 0}</span>
                    </button>
                    <button class="interaction-btn">
                        <span class="material-symbols-rounded">chat_bubble</span>
                        <span>Reply</span>
                    </button>
                </div>
            </div>
        `;
    });
});