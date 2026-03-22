// 1. MODULE IMPORTS (Must be at the very top)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// 2. CONFIGURATION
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
const postCollection = collection(db, "posts");
const ADMIN_PASSWORD = "beng45"; 

// 3. GLOBAL DELETE FUNCTION
// Modules don't automatically share functions with HTML. We must attach it to 'window'.
window.deletePost = async (id) => {
    const pass = prompt("Enter Admin Password to delete:");
    if (pass === ADMIN_PASSWORD) {
        try {
            await deleteDoc(doc(db, "posts", id));
        } catch (e) {
            console.error("Delete failed:", e);
        }
    } else {
        alert("Incorrect password.");
    }
};

// 4. THE MAIN LOGIC
document.addEventListener('DOMContentLoaded', () => {
    
    // --- NAV & THEME TOGGLE ---
    const menuBtn = document.getElementById('menu-toggle');
    const navItems = document.getElementById('nav-links');
    const themeBtn = document.getElementById('theme-toggle');
    const body = document.body;

    // Hamburger Menu Logic
    if (menuBtn && navItems) {
        menuBtn.onclick = () => {
            navItems.classList.toggle('active');
            menuBtn.classList.toggle('open');
        };
    }

    // Theme Persistence
    if (localStorage.getItem('fx-theme') === 'light') {
        body.classList.add('light-mode');
    }

    if (themeBtn) {
        themeBtn.onclick = (e) => {
            e.preventDefault();
            body.classList.toggle('light-mode');
            localStorage.setItem('fx-theme', body.classList.contains('light-mode') ? 'light' : 'dark');
        };
    }

    // --- FIREBASE FEED & ADMIN ---
    const feedDisplay = document.getElementById('firebase-feed');
    const adminBtn = document.getElementById('show-admin-btn');
    const adminForm = document.getElementById('admin-form-container');
    const submitBtn = document.getElementById('submit-post');

    // Admin Panel Toggle
    if (adminBtn) {
        adminBtn.onclick = () => {
            adminForm.style.display = (adminForm.style.display === 'none' || adminForm.style.display === '') ? 'block' : 'none';
        };
    }

    // Post Submission
    if (submitBtn) {
        submitBtn.onclick = async () => {
            const pass = document.getElementById('admin-pass').value;
            const title = document.getElementById('post-title').value;
            const content = document.getElementById('post-content').value;
            const ytLink = document.getElementById('post-youtube').value;

            if (pass !== ADMIN_PASSWORD) {
                alert("Incorrect Admin Password!");
                return;
            }

            if (!title || !content) {
                alert("Please fill in the title and content.");
                return;
            }

            try {
                await addDoc(postCollection, {
                    title,
                    content,
                    youtube: ytLink,
                    timestamp: Date.now()
                });
                // Success - Clear form
                document.getElementById('admin-pass').value = "";
                document.getElementById('post-title').value = "";
                document.getElementById('post-content').value = "";
                document.getElementById('post-youtube').value = "";
                adminForm.style.display = 'none';
            } catch (err) {
                console.error("Error adding document: ", err);
            }
        };
    }

    // Real-time Feed Listener
    if (feedDisplay) {
        const q = query(postCollection, orderBy("timestamp", "desc"));
        onSnapshot(q, (snapshot) => {
            feedDisplay.innerHTML = "";
            if (snapshot.empty) {
                feedDisplay.innerHTML = "<p style='text-align:center; color:var(--text-muted); padding:20px;'>No posts yet. Start by adding one above.</p>";
                return;
            }

            snapshot.forEach((postDoc) => {
                const data = postDoc.data();
                const date = new Date(data.timestamp).toLocaleDateString();
                
                // YouTube Embed Logic
                let ytEmbed = "";
                if (data.youtube && data.youtube.includes("v=")) {
                    const videoId = data.youtube.split("v=")[1].split("&")[0];
                    ytEmbed = `<iframe width="100%" height="250" src="https://www.youtube.com/embed/${videoId}" frameborder="0" allowfullscreen style="border-radius:12px; margin-top:15px; border: 1px solid var(--border-subtle);"></iframe>`;
                }

                feedDisplay.innerHTML += `
                    <div class="feed-card" style="padding: 25px 0; border-bottom: 1px solid var(--border-subtle);">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="timestamp">${date}</span>
                            <button onclick="deletePost('${postDoc.id}')" style="background:none; border:none; color:#ff4444; cursor:pointer; font-size:0.75rem;">Delete</button>
                        </div>
                        <h4 style="margin: 10px 0; color:var(--accent-mint); font-size: 1.2rem;">${data.title}</h4>
                        <p style="white-space: pre-wrap; color:var(--text-secondary);">${data.content}</p>
                        ${ytEmbed}
                    </div>
                `;
            });
        });
    }
});