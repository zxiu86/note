/**
 * Account Manager - CINE LINK
 * الإصدار: 4.0 (ES2022)
 * إدارة الحساب الشخصي + معرض الخلفيات 4K
 */

// ========== إدارة الحساب ==========
const AccountManager = {
    init() {
        this.updateAccountPage();
    },

    updateAccountPage() {
        const username = Storage.getUser();
        const avatar = Storage.getAvatar();
        const defaultAvatar = CINE_DB.avatars?.[0] || '';

        // تحديث النصوص (الاسم)
        const nameElements = ['nav-username', 'nav-username-mobile', 'account-username'];
        nameElements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = username || 'الحساب';
        });

        // تحديث الأيقونات (الأفاتار)
        const avatarElements = ['nav-avatar', 'nav-avatar-mobile', 'account-avatar'];
        avatarElements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.src = avatar || defaultAvatar;
        });
    },

    changeAvatar() {
        const current = Storage.getAvatar();
        const idx = CINE_DB.avatars.indexOf(current);
        const nextIdx = (idx + 1) % CINE_DB.avatars.length;
        const newAvatar = CINE_DB.avatars[nextIdx];
        
        Storage.saveAvatar(newAvatar);
        this.updateAccountPage();
        UI?.showToast('✅ تم تغيير الصورة الشخصية');
    },

    shareSite() {
        if (navigator.share) {
            navigator.share({
                title: 'CINE LINK',
                text: 'شاهد الأفلام والمسلسلات',
                url: window.location.href
            }).catch(() => UI?.showToast('تم إلغاء المشاركة'));
        } else {
            navigator.clipboard.writeText(window.location.href);
            UI?.showToast('📋 تم نسخ الرابط! شاركه مع أصدقائك');
        }
    },

    logout() {
        if (confirm('تسجيل الخروج؟')) {
            Storage.clearUser();
            location.reload();
        }
    }
};

// ========== معرض الخلفيات 4K (مع دعم أبعاد الشاشة) ==========
const BackgroundGallery = {
    currentAspect: '16:9',
    currentBackground: null,
    
    backgrounds: {
        '16:9': [
            { id: 1, name: 'Cinematic Horizon', file: 'bg1.webp' },
            { id: 2, name: 'Hollywood Sunset', file: 'bg2.webp' },
            { id: 3, name: 'Movie Night', file: 'bg3.webp' },
            { id: 4, name: 'Stars & Cinema', file: 'bg4.webp' },
            { id: 5, name: 'Classic Era', file: 'bg5.webp' }
        ],
        '9:16': [
            { id: 1, name: 'Mobile Cinema', file: 'bg1.webp' },
            { id: 2, name: 'Vertical Film', file: 'bg2.webp' },
            { id: 3, name: 'Movie Poster', file: 'bg3.webp' },
            { id: 4, name: 'Night Cinema', file: 'bg4.webp' },
            { id: 5, name: 'Classic Mood', file: 'bg5.webp' }
        ]
    },

    // ========== التهيئة ==========
    init() {
        const hasSelectedBefore = localStorage.getItem('cine_background_ever_selected');
        const savedAspect = localStorage.getItem('cine_background_aspect');
        const savedBgId = localStorage.getItem('cine_background_id');

        // أول مرة يدخل فيها المستخدم إطلاقاً
        if (!hasSelectedBefore) {
            this.setDefaultExternalBackground();
            return;
        }

        // استعادة آخر اختيار للمستخدم
        if (savedAspect && (savedAspect === '16:9' || savedAspect === '9:16')) {
            this.currentAspect = savedAspect;
        }

        const bgList = this.backgrounds[this.currentAspect];
        let selectedBg = bgList[0];

        if (savedBgId) {
            const found = bgList.find(b => b.id == savedBgId);
            if (found) selectedBg = found;
        }

        this.currentBackground = selectedBg;
        this.applyBackground(this.currentBackground);
        this.updateButtonText(this.currentBackground.name);
    },

    // ========== الخلفية الافتراضية المنفصلة ==========
    setDefaultExternalBackground() {
        const defaultUrl = 'picture/background.webp';
        this.injectBackgroundStyle(defaultUrl, '115% auto');
        this.currentBackground = null;
        this.updateButtonText('خلفية افتراضية');
    },

    // ========== حقن الـ Style ديناميكياً ==========
    injectBackgroundStyle(url, size) {
        const style = document.createElement('style');
        style.textContent = `
            .sections-background::before {
                background-image: url('${url}') !important;
                background-size: ${size};
                background-position: center center;
                background-repeat: no-repeat;
            }
        `;
        const oldStyle = document.getElementById('dynamic-bg-style');
        if (oldStyle) oldStyle.remove();
        style.id = 'dynamic-bg-style';
        document.head.appendChild(style);
    },

    // ========== الحصول على رابط الصورة ==========
    getBackgroundUrl(bg, aspect) {
        const folder = aspect === '16:9' ? 'background16' : 'background9';
        return `picture/${folder}/${bg.file}`;
    },

    // ========== تطبيق الخلفية ==========
    applyBackground(bg) {
        const url = this.getBackgroundUrl(bg, this.currentAspect);
        const size = this.currentAspect === '16:9' ? '115% auto' : 'auto 115%';
        this.injectBackgroundStyle(url, size);
        
        localStorage.setItem('cine_background_id', bg.id);
        localStorage.setItem('cine_background_aspect', this.currentAspect);
        localStorage.setItem('cine_background_ever_selected', 'true');
        
        this.currentBackground = bg;
        this.updateButtonText(bg.name);
    },

    // ========== تحديث النص في زر الإعدادات ==========
    updateButtonText(name) {
        const span = document.getElementById('background-name');
        if (span) span.textContent = name;
    },

    // ========== تبديل أبعاد الشاشة ==========
    setAspect(aspect) {
        if (this.currentAspect === aspect) return;
        
        this.currentAspect = aspect;
        const bgList = this.backgrounds[aspect];
        const savedBgId = localStorage.getItem('cine_background_id');
        let selectedBg = bgList[0];
        
        if (savedBgId) {
            const found = bgList.find(b => b.id == savedBgId);
            if (found) selectedBg = found;
        }
        
        this.currentBackground = selectedBg;
        this.applyBackground(this.currentBackground);
        this.renderGallery();
        this.updateActiveAspectButton();
        UI?.showToast(`📱 تم التبديل إلى وضع ${aspect}`);
    },

    // ========== تحديث حالة أزرار الأبعاد ==========
    updateActiveAspectButton() {
        const btns = document.querySelectorAll('.aspect-btn');
        btns.forEach(btn => {
            const aspect = btn.getAttribute('data-aspect');
            if (aspect === this.currentAspect) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    },

    // ========== فتح المعرض ==========
    open() {
        const modal = document.getElementById('background-gallery-modal');
        if (!modal) return;
        
        this.renderGallery();
        this.updateActiveAspectButton();
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    },

    // ========== إغلاق المعرض ==========
    close() {
        const modal = document.getElementById('background-gallery-modal');
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    },

    // ========== عرض الخلفيات في المعرض ==========
    renderGallery() {
        const grid = document.getElementById('gallery-grid');
        if (!grid) return;
        
        const bgList = this.backgrounds[this.currentAspect];
        const isActive = (bg) => this.currentBackground?.id === bg.id;
        const getPlaceholderSize = () => this.currentAspect === '16:9' ? '300x169' : '169x300';
        
        grid.innerHTML = bgList.map(bg => `
            <div class="gallery-item ${isActive(bg) ? 'active' : ''}" onclick="BackgroundGallery.select(${bg.id})">
                <img src="${this.getBackgroundUrl(bg, this.currentAspect)}" 
                     alt="${bg.name}" 
                     loading="lazy"
                     onerror="this.src='https://placehold.co/${getPlaceholderSize()}/6366f1/white?text=${encodeURIComponent(bg.name)}'">
                <div class="gallery-item-title">${bg.name}</div>
            </div>
        `).join('');
    },

    // ========== اختيار خلفية ==========
    select(id) {
        const bgList = this.backgrounds[this.currentAspect];
        const selected = bgList.find(b => b.id === id);
        if (selected) {
            this.applyBackground(selected);
            this.close();
            UI?.showToast(`✅ تم تغيير الخلفية إلى ${selected.name}`);
        }
    },

    // ========== استعادة الخلفية الافتراضية ==========
    reset() {
        localStorage.removeItem('cine_background_ever_selected');
        localStorage.removeItem('cine_background_id');
        localStorage.removeItem('cine_background_aspect');
        
        this.currentAspect = '16:9';
        this.setDefaultExternalBackground();
        this.close();
        UI?.showToast('↺ تم استعادة الخلفية الافتراضية');
    }
};

// ========== التشغيل التلقائي ==========
const initBackgroundGallery = () => BackgroundGallery.init();
const initAccountManager = () => AccountManager.init();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBackgroundGallery);
    document.addEventListener('DOMContentLoaded', initAccountManager);
} else {
    initBackgroundGallery();
    initAccountManager();
}

// ========== ربط الدوال للنطاق العام (للاستدعاء من HTML) ==========
window.BackgroundGallery = BackgroundGallery;
window.changeAvatar = () => AccountManager.changeAvatar();
window.shareSite = () => AccountManager.shareSite();
window.logout = () => AccountManager.logout();

// حذف الدوال القديمة غير المستخدمة (toggleTheme, reportProblem)
window.toggleTheme = () => UI?.showToast('🎨 تم تغيير المظهر (قيد التطوير)');
window.reportProblem = () => window.openReportModal?.();