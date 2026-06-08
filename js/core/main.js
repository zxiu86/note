/**
 * CINE LINK — MAIN HANDLER v3.0 (ES6+ Modern)
 */

const App = {
    lazyObserver: null,
    currentReportType: null,

    init() {
        const user = Storage.getUser();
        user ? this.startApp(user) : this.showLogin();
    },

    showLogin() {
        const btn = document.getElementById('login-btn');
        if (!btn) return;

        btn.addEventListener('click', () => {
            const name = document.getElementById('username')?.value.trim();
            if (!name) {
                UI?.showToast('وين اسمك؟ لا تدخل بدون هوية! ✍️');
                return;
            }
            Storage.saveUser(name);
            Storage.saveAvatar(CINE_DB.avatars?.[0] ?? '');
            this.startApp(name);
        });

        const input = document.getElementById('username');
        input?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') btn.click();
        });
    },

    startApp(username) {
        const splash = document.getElementById('splash-screen');
        if (splash) {
            splash.classList.add('splash-fade-out');
            setTimeout(() => splash.style.display = 'none', 800);
        }

        const mainApp = document.getElementById('main-app');
        if (mainApp) mainApp.style.display = 'flex';

        ContentManager?.initDefaultData();
        UI?.init();
        SearchModule?.init();
        HeroSlider?.init();
        AccountManager?.init();

        this.renderContent();
        this.setupNavigation();

        const zid = Storage.getZID();
        console.log('Your ZID:', zid);

        if (username.toLowerCase() === 'zizo') {
             Storage.setAdminZID(zid);
             this.showAdminButton();
             UI?.showToast('وضع الأدمن مفعل! 👑');
}

        UI?.navigate('home');
        UI?.showToast(`أهلاً بك يا ${username} 🎬`);
        // بعد AccountManager?.init();
        BackgroundGallery?.init();
    },

    showAdminButton() {
        const navItems = document.querySelector('.nav-items');
        const bottomNav = document.getElementById('bottom-nav');
        

        const adminBtnHTML = `
            <button class="nav-item" onclick="App.navigateTo('control.html')">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
                <span>الأدمن</span>
            </button>`;

        if (navItems) {
            const temp = document.createElement('div');
            temp.innerHTML = adminBtnHTML.trim();
            navItems.appendChild(temp.firstElementChild);
        }

        if (bottomNav) {
            const btn = document.createElement('button');
            btn.className = 'nav-btn';
            btn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
                <span>أدمن</span>`;
            btn.addEventListener('click', () => this.navigateTo('control.html'));

            const accountBtn = bottomNav.querySelector('.account-nav-btn');
            accountBtn
                ? bottomNav.insertBefore(btn, accountBtn)
                : bottomNav.appendChild(btn);
        }
    },

    navigateTo(url) {
        const veil = document.getElementById('page-veil');
        if (veil) {
            veil.style.opacity = '1';
            veil.style.pointerEvents = 'all';
            setTimeout(() => window.location.href = url, 380);
            return;
        }
        document.body.style.transition = 'opacity 0.35s ease';
        document.body.style.opacity = '0';
        setTimeout(() => window.location.href = url, 370);
    },

    createCardHTML(item) {
        const inList = Storage.isInMyList(item.id);
        const safeTitle = (item.titleAr ?? '').replace(/'/g, "\\'");
        const safePoster = (item.poster ?? '').replace(/'/g, "\\'");

        return `
            <div class="movie-card cinematic-card" data-id="${item.id}" onclick="App.navigateTo('movie.html?id=${item.id}')">
                <div class="card-image-wrapper skeleton">
                    <img 
                        data-src="${item.poster}" 
                        alt="${item.titleAr}" 
                        class="img-lazy" 
                        loading="lazy"
                        onerror="this.parentElement.classList.remove('skeleton'); this.src='https://via.placeholder.com/200x300/1a1d2e/6366f1?text=CINE'"
                    >
                </div>
                <div class="card-overlay">
                    <div class="card-rating">⭐ ${item.rating ?? '8.0'}</div>
                    <h3>${item.titleAr}</h3>
                    <p>${item.year} • ${item.category}</p>
                </div>
                <button 
                    class="add-to-list-btn" 
                    onclick="event.stopPropagation(); App.toggleMyList(${item.id}, '${safeTitle}', '${safePoster}', '${item.year}', '${item.category}')"
                    title="${inList ? 'إزالة من قائمتي' : 'أضف لقائمتي'}"
                >
                    <svg viewBox="0 0 24 24" fill="${inList ? '#ef4444' : 'none'}" stroke="white" stroke-width="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                </button>
            </div>
        `;
    },

    initLazyLoading() {
        if (!('IntersectionObserver' in window)) {
            document.querySelectorAll('.img-lazy[data-src]').forEach(img => {
                img.src = img.dataset.src;
                img.classList.add('loaded');
                img.parentElement?.classList.remove('skeleton');
            });
            return;
        }

        this.lazyObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                const img = entry.target;
                const src = img.dataset.src;

                if (!src) return;

                img.src = src;
                img.onload = () => {
                    img.classList.add('loaded');
                    img.parentElement?.classList.remove('skeleton');
                    this.lazyObserver?.unobserve(img);
                };
                img.onerror = () => {
                    img.parentElement?.classList.remove('skeleton');
                    this.lazyObserver?.unobserve(img);
                };
            });
        }, {
            rootMargin: '100px 0px',
            threshold: 0.01
        });
    },

    refreshLazyLoading() {
        if (!this.lazyObserver) this.initLazyLoading();
        document.querySelectorAll('.img-lazy:not(.loaded)').forEach(img => {
            this.lazyObserver?.observe(img);
        });
    },

    renderContent() {
        this.drawGrid('movies-2026', CINE_DB.movies2026);
        this.drawGrid('series-2026', CINE_DB.series2026);
        this.drawGrid('anime', CINE_DB.anime);
        this.initLazyLoading();
        this.refreshLazyLoading();
    },

    drawGrid(containerId, data) {
        const container = document.getElementById(containerId);
        if (!container || !data?.length) {
            if (container) {
                container.innerHTML = `
                    <div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: var(--text-muted);">
                        لا يوجد محتوى حالياً
                    </div>`;
            }
            return;
        }

        container.innerHTML = data.map(item => this.createCardHTML(item)).join('');
        this.refreshLazyLoading();
    },

    toggleMyList(id, title, poster, year, category) {
        const btn = document.querySelector(`[data-id="${id}"] .add-to-list-btn svg`);

        if (Storage.isInMyList(id)) {
            Storage.removeFromMyList(id);
            UI?.showToast('تم الإزالة من قائمتك ❌');
        } else {
            Storage.addToMyList({ id, titleAr: title, poster, year, category });
            UI?.showToast('تمت الإضافة إلى قائمتك ✅');
            if (btn) {
                btn.style.fill = '#ef4444';
                btn.parentElement?.classList.add('heart-pop');
                setTimeout(() => btn.parentElement?.classList.remove('heart-pop'), 400);
            }
        }

        this.renderContent();
        this.loadMyList();
    },

    loadMyList() {
        const grid = document.getElementById('mylist-grid');
        const empty = document.getElementById('empty-mylist');
        const list = Storage.getMyList();

        if (!grid) return;

        if (list.length === 0) {
            grid.style.display = 'none';
            if (empty) empty.style.display = 'block';
            return;
        }

        grid.style.display = 'grid';
        if (empty) empty.style.display = 'none';

        grid.innerHTML = list.map(item => {
            const safeTitle = (item.titleAr ?? '').replace(/'/g, "\\'");
            const safePoster = (item.poster ?? '').replace(/'/g, "\\'");

            return `
                <div class="movie-card cinematic-card" style="position: relative; cursor: pointer;" onclick="App.navigateTo('movie.html?id=${item.id}')">
                    <div class="card-image-wrapper skeleton">
                        <img 
                            data-src="${item.poster}" 
                            alt="${item.titleAr}" 
                            class="img-lazy" 
                            loading="lazy"
                            onerror="this.parentElement.classList.remove('skeleton'); this.src='https://via.placeholder.com/200x300/1a1d2e/6366f1?text=CINE'"
                        >
                    </div>
                    <div class="card-overlay">
                        <h3>${item.titleAr}</h3>
                        <p>${item.year} • ${item.category}</p>
                    </div>
                    <button 
                        class="add-to-list-btn" 
                        style="background: rgba(239,68,68,0.8);"
                        onclick="event.stopPropagation(); App.toggleMyList(${item.id}, '${safeTitle}', '${safePoster}', '${item.year}', '${item.category}')"
                    >
                        <svg viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2" style="width: 18px; height: 18px;">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                    </button>
                </div>
            `;
        }).join('');

        this.refreshLazyLoading();
    },

    showSectionModal(type, title) {
        const modal = document.getElementById('section-modal');
        const modalTitle = document.getElementById('modal-title');
        const modalGrid = document.getElementById('modal-grid');

        if (!modal || !CINE_DB[type]) return;

        modalTitle.textContent = title;
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        const data = CINE_DB[type] ?? [];

        modalGrid.innerHTML = data.map((item, idx) => {
            const safeTitle = (item.titleAr ?? '').replace(/'/g, "\\'");
            const safePoster = (item.poster ?? '').replace(/'/g, "\\'");

            return `
                <div class="cinematic-card modal-card-enter" style="animation-delay: ${idx * 0.04}s" onclick="App.navigateTo('movie.html?id=${item.id}')">
                    <div class="card-image-wrapper skeleton">
                        <img 
                            data-src="${item.poster}" 
                            alt="${item.titleAr}" 
                            class="img-lazy" 
                            loading="lazy"
                            onerror="this.parentElement.classList.remove('skeleton'); this.src='https://via.placeholder.com/200x300/1a1d2e/6366f1?text=CINE'"
                        >
                    </div>
                    <div class="card-overlay">
                        <div class="card-rating">⭐ ${item.rating ?? '8.0'}</div>
                        <h3>${item.titleAr}</h3>
                        <p>${item.year} • ${item.category}</p>
                    </div>
                    <button 
                        class="add-to-list-btn" 
                        onclick="event.stopPropagation(); App.toggleMyList(${item.id}, '${safeTitle}', '${safePoster}', '${item.year}', '${item.category}')"
                    >
                        <svg viewBox="0 0 24 24" fill="${Storage.isInMyList(item.id) ? '#ef4444' : 'none'}" stroke="white" stroke-width="2" style="width: 18px; height: 18px;">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                    </button>
                </div>
            `;
        }).join('');

        this.refreshLazyLoading();
    },

    closeSectionModal() {
        const modal = document.getElementById('section-modal');
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    },

    openReportModal() {
        const modal = document.getElementById('report-modal');
        if (!modal) return;

        modal.style.display = 'flex';
        this.currentReportType = null;

        const details = document.getElementById('report-details');
        const text = document.getElementById('report-text');
        const submitBtn = document.getElementById('submit-report-btn');

        if (details) details.style.display = 'none';
        if (text) text.value = '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.style.opacity = '0.5';
        }

        document.querySelectorAll('.report-option').forEach(btn => {
            btn.style.borderColor = 'transparent';
            btn.style.background = 'var(--bg-tertiary)';
        });
    },

    closeReportModal() {
        const modal = document.getElementById('report-modal');
        if (modal) modal.style.display = 'none';
    },

    selectReportType(type) {
        this.currentReportType = type;

        const details = document.getElementById('report-details');
        const submitBtn = document.getElementById('submit-report-btn');

        if (details) details.style.display = 'block';
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
        }

        const types = ['broken', 'quality', 'suggestion', 'request'];
        document.querySelectorAll('.report-option').forEach((btn, index) => {
            if (types[index] === type) {
                btn.style.borderColor = 'var(--accent-primary)';
                btn.style.background = 'rgba(99, 102, 241, 0.1)';
            } else {
                btn.style.borderColor = 'transparent';
                btn.style.background = 'var(--bg-tertiary)';
            }
        });
    },

    submitReport() {
        const text = document.getElementById('report-text')?.value ?? '';
        if (!this.currentReportType) return;

        const reports = JSON.parse(localStorage.getItem('cine_reports') || '[]');
        reports.push({
            id: Date.now(),
            type: this.currentReportType,
            text,
            user: Storage.getUser(),
            zid: Storage.getZID(),
            date: new Date().toISOString(),
            status: 'new'
        });

        localStorage.setItem('cine_reports', JSON.stringify(reports));
        UI?.showToast('تم إرسال البلاغ، شكراً لك! 📩');
        this.closeReportModal();
    },

    setupNavigation() {
        document.querySelectorAll('.nav-item[data-page], .nav-btn[data-page]').forEach(btn => {
            btn.addEventListener('click', () => {
                const page = btn.getAttribute('data-page');
                if (page === 'mylist') this.loadMyList();
                UI?.navigate(page);
            });
        });
    },
    
    
    loadPersonalSuggestions: function() {
    if (typeof Suggestions === 'undefined') return;
    var userZID = Storage.getZID();
    var suggestions = Suggestions.getForUser(userZID, 10);
    var container = document.getElementById('personal-suggestions');
    if (container) {
        container.innerHTML = suggestions.map(item => this.createCardHTML(item)).join('');
        this.refreshLazyLoading();
    }
}
};

const backToHome = () => UI?.navigate('home');


// ==================== Global Functions for HTML onclick ====================
window.openReportModal = () => App.openReportModal();
window.closeReportModal = () => App.closeReportModal();
window.selectReportType = (type) => App.selectReportType(type);
window.submitReport = () => App.submitReport();

window.changeAvatar = () => {
    const avatars = CINE_DB.avatars;
    if (!avatars || avatars.length === 0) {
        UI?.showToast('لا توجد صور متاحة');
        return;
    }

    const modal = document.getElementById('avatar-modal');
    const grid = document.getElementById('avatar-grid');
    if (!modal || !grid) return;

    // تعبئة الشبكة بالصور
    grid.innerHTML = avatars.map((url, index) => `
        <div class="avatar-option" data-url="${url}" style="cursor: pointer; text-align: center;">
            <img src="${url}" alt="Avatar ${index+1}" style="width: 70px; height: 70px; border-radius: 50%; border: 2px solid var(--accent-primary); object-fit: cover; transition: all 0.2s;">
            <div style="font-size: 0.7rem; margin-top: 0.3rem; color: var(--text-muted);">صورة ${index+1}</div>
        </div>
    `).join('');

    // إضافة حدث النقر لكل صورة
    document.querySelectorAll('.avatar-option').forEach(option => {
        option.addEventListener('click', () => {
            const newAvatar = option.dataset.url;
            Storage.saveAvatar(newAvatar);
            // تحديث جميع أماكن ظهور الأفاتار
            document.querySelectorAll('#account-avatar, #nav-avatar, #nav-avatar-mobile').forEach(img => {
                if (img) img.src = newAvatar;
            });
            UI?.showToast('تم تغيير الصورة بنجاح');
            closeAvatarModal();
        });
    });

    modal.style.display = 'flex';
};

window.closeAvatarModal = () => {
    const modal = document.getElementById('avatar-modal');
    if (modal) modal.style.display = 'none';
};

window.toggleTheme = () => {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('cine_theme', newTheme);
    const themeText = document.getElementById('theme-text');
    if (themeText) themeText.textContent = newTheme === 'dark' ? 'داكن' : 'فاتح';
    UI?.showToast(`تم التبديل إلى المظهر ${newTheme === 'dark' ? 'الداكن' : 'الفاتح'}`);
};

window.shareSite = () => {
    if (navigator.share) {
        navigator.share({
            title: 'CINE LINK',
            text: 'انضم لمشاهدة أحدث الأفلام والمسلسلات',
            url: window.location.href
        }).catch(() => UI?.showToast('تم إلغاء المشاركة'));
    } else {
        navigator.clipboard.writeText(window.location.href);
        UI?.showToast('تم نسخ الرابط! شاركه مع أصدقائك');
    }
};

window.logout = () => {
    if (confirm('هل تريد تسجيل الخروج؟')) {
        Storage.clearUser();
        localStorage.removeItem('cine_user');
        localStorage.removeItem('cine_avatar');
        location.reload();
    }
};

// ========== Welcome Modal System ==========
const WelcomeModal = {
    modal: null,
    imageUrl: 'picture/welcome.png',  // صورتك المحلية
    
    init: function() {
        this.modal = document.getElementById('welcomeModal');
        if (!this.modal) return;
        
        var hasSeenWelcome = localStorage.getItem('cine_welcome_seen');
        var user = Storage.getUser();
        
        if (!hasSeenWelcome && user) {
            this.setImage();
            this.modal.style.display = 'flex';
        }
    },
    
    setImage: function() {
        var img = document.getElementById('welcomeImage');
        if (img) {
            img.src = this.imageUrl;
            img.onerror = function() {
                // إذا فشل تحميل الصورة، استخدم نص بديل
                this.src = 'https://via.placeholder.com/512x512/6366f1/white?text=CINE+LINK';
                console.warn('⚠️ الصورة picture/welcome.png لم يتم العثور عليها');
            };
        }
    },
    
    close: function(savePreference) {
        var checkbox = document.getElementById('dontShowAgain');
        if (checkbox && checkbox.checked) {
            localStorage.setItem('cine_welcome_seen', 'true');
        }
        
        if (this.modal) {
            this.modal.classList.add('hide');
            setTimeout(function() {
                if (WelcomeModal.modal) {
                    WelcomeModal.modal.style.display = 'none';
                    WelcomeModal.modal.classList.remove('hide');
                }
            }, 300);
        }
    },
    
    hideForever: function() {
        var checkbox = document.getElementById('dontShowAgain');
        if (checkbox) {
            checkbox.checked = true;
            this.close(true);
        }
    }
};// ========== نظام تسجيل الدخول المتقدم (Supabase) ==========
const Auth = {
    async loginWithSupabase(email, password, username) {
        try {
            const supabase = await getSupabase();
            
            // محاولة تسجيل الدخول
            let { data, error } = await supabase.auth.signInWithPassword({
                email: email,
                password: password
            });
            
            // إذا لم يكن موجوداً، قم بإنشاء حساب جديد
            if (error && error.message.includes('Invalid login credentials')) {
                const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                    email: email,
                    password: password,
                    options: {
                        data: { username: username, role: username === 'zizo' ? 'admin' : 'user' }
                    }
                });
                
                if (signUpError) throw signUpError;
                data = signUpData;
                
                // إضافة المستخدم إلى جدول users
                const zid = Storage.getZID() || Storage.generateZID();
                if (!Storage.getZID()) localStorage.setItem('cine_zid', zid);
                
                await SupabaseDB.addUser({
                    zid: zid,
                    name: username,
                    email: email,
                    avatar: Storage.getAvatar() || 'picture/avatar1.png',
                    joined_at: new Date().toISOString(),
                    is_admin: (username === 'zizo')
                });
            } else if (error) {
                throw error;
            }
            
            // حفظ الجلسة
            localStorage.setItem('supabase_session', JSON.stringify(data.session));
            
            // إذا كان zizo، أعطه صلاحيات الأدمن
            if (username === 'zizo') {
                await supabase.from('users')
                    .update({ is_admin: true })
                    .eq('email', email);
                Storage.setAdminZID(Storage.getZID());
            }
            
            // حفظ معلومات المستخدم المحلية
            Storage.saveUser(username);
            Storage.saveAvatar(CINE_DB.avatars?.[0] ?? '');
            
            return true;
        } catch (error) {
            console.error('Login failed:', error);
            UI?.showToast('❌ فشل تسجيل الدخول: ' + error.message);
            return false;
        }
    },
    
    async logout() {
        if (typeof signOut !== 'undefined') {
            await signOut();
        }
        Storage.clearUser();
        localStorage.removeItem('supabase_session');
        location.reload();
    }
};

// تعديل showLogin في App
showLogin() {
    const btn = document.getElementById('login-btn');
    if (!btn) return;

    btn.addEventListener('click', async () => {
        const email = document.getElementById('login-email')?.value.trim();
        const password = document.getElementById('login-password')?.value;
        const name = document.getElementById('username')?.value.trim();
        
        if (!email || !password || !name) {
            UI?.showToast('✍️ الرجاء إدخال البريد الإلكتروني، كلمة المرور، والاسم');
            return;
        }
        
        const success = await Auth.loginWithSupabase(email, password, name);
        if (success) {
            this.startApp(name);
        }
    });

    const input = document.getElementById('username');
    input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') btn.click();
    });
}