/**
 * control.js - لوحة تحكم CINE LINK (نسخة كاملة وآمنة)
 * الإصدار: 3.1
 * يعتمد على localStorage و ContentManager مع آلية انتظار ذكية
 */

const Control = {
    currentSection: 'dashboard',
    currentUser: null,
    currentContentFilter: 'all',
    currentReportFilter: 'all',
    analyticsPeriod: 'day',
    initialized: false,

    // ========== آلية انتظار آمنة لـ ContentManager ==========
    async waitForContentManager() {
        const maxAttempts = 15;
        const delay = 200;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            if (typeof ContentManager !== 'undefined' && typeof ContentManager.getMovies === 'function') {
                console.log('✅ ContentManager loaded');
                return true;
            }
            console.warn(`⏳ انتظار ContentManager (${attempt}/${maxAttempts})`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }

        console.error('❌ ContentManager not loaded after retries');
        return false;
    },

    // ========== إظهار رسالة خطأ في الواجهة ==========
    showLoadingError() {
        const container = document.querySelector('.control-main') || document.body;
        const errorBox = document.createElement('div');
        errorBox.innerHTML = `
            <div style="padding:30px; margin:20px; border-radius:16px; background:#7f1d1d; color:white; text-align:center;">
                <h3>⚠️ خطأ في تحميل البيانات</h3>
                <p>حدث خطأ في تحميل البيانات، حاول تحديث الصفحة</p>
                <button onclick="location.reload()" style="margin-top:10px; padding:10px 18px; border:none; border-radius:8px; cursor:pointer;">تحديث الصفحة</button>
            </div>
        `;
        container.prepend(errorBox);
    },

    // ========== التهيئة الرئيسية (معدلة) ==========
    async init() {
        if (this.initialized) return true;

        const ready = await this.waitForContentManager();
        if (!ready) {
            this.showLoadingError();
            return false;
        }

        try {
            this.loadAdminInfo();
            this.loadDashboardData();
            this.setupEventListeners();
            this.startRealtimeUpdates();
            this.loadAds();
            this.initBackup();

            // تحميل الأقسام الأخرى عند التبديل إليها لاحقاً
            this.initialized = true;
            console.log('✅ Control initialized successfully');
            return true;
        } catch (error) {
            console.error('❌ Control initialization failed:', error);
            this.showLoadingError();
            return false;
        }
    },

    // ========== Admin Info (ثابت) ==========
    loadAdminInfo() {
        const adminName = 'مدير النظام';
        const adminAvatar = 'picture/avatar1.png';

        const nameSpan = document.getElementById('admin-name');
        if (nameSpan) nameSpan.textContent = adminName;

        const avatarImg = document.getElementById('admin-avatar');
        if (avatarImg) avatarImg.src = adminAvatar;
    },

    // ========== Backup System ==========
    loadBackupSection() {
        const container = document.getElementById('backup-section');
        if (container && typeof Backup !== 'undefined') {
            container.innerHTML = Backup.renderBackupUI();
        }
    },

    initBackup() {
        this.loadBackupSection();
    },

    // ========== Sidebar & Navigation ==========
    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.querySelector('.sidebar-overlay');
        if (sidebar) sidebar.classList.toggle('open');
        if (overlay) overlay.classList.toggle('active');
    },

    closeSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.querySelector('.sidebar-overlay');
        if (sidebar) sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('active');
    },

    switchSection(section) {
        document.querySelectorAll('.control-section').forEach(s => {
            s.classList.remove('active');
        });
        
        const targetSection = document.getElementById(`section-${section}`);
        if (targetSection) targetSection.classList.add('active');

        const titles = {
            dashboard: 'لوحة التحكم',
            users: 'إدارة المستخدمين',
            reports: 'البلاغات',
            content: 'إدارة المحتوى',
            analytics: 'الإحصائيات',
            ads: 'الإعلانات'
        };

        const pageTitle = document.getElementById('page-title');
        if (pageTitle) pageTitle.textContent = titles[section];

        const mobileTitle = document.getElementById('mobile-page-title');
        if (mobileTitle) mobileTitle.textContent = titles[section];

        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        
        const activeBtn = document.querySelector(`[data-section="${section}"]`);
        if (activeBtn) activeBtn.classList.add('active');

        this.closeSidebar();

        const sectionHandlers = {
            users: () => this.loadUsers(),
            reports: () => this.loadReports(),
            content: () => this.loadContent(),
            analytics: () => {
                this.loadAnalytics();
                setTimeout(() => this.loadBackupSection(), 100);
            },
            ads: () => this.loadAds()
        };
        
        if (sectionHandlers[section]) sectionHandlers[section]();
    },

    // ========== Dashboard ==========
    loadDashboardData() {
        const users = this.getAllUsers();
        const reports = this.getAllReports();
        const movies = ContentManager.getMovies().length;
        const series = ContentManager.getSeries().length;
        const anime = ContentManager.getAnime().length;
        const totalContent = movies + series + anime;

        const statUsers = document.getElementById('stat-users');
        if (statUsers) statUsers.textContent = users.length;

        const statReports = document.getElementById('stat-reports');
        if (statReports) {
            statReports.textContent = reports.filter(r => r.status === 'new').length;
        }

        const statMovies = document.getElementById('stat-movies');
        if (statMovies) statMovies.textContent = totalContent;

        const statWatchHours = document.getElementById('stat-watch-hours');
        if (statWatchHours && typeof Stats !== 'undefined') {
            statWatchHours.textContent = `${Stats.getTotalWatchHours()} ساعة`;
        } else if (statWatchHours) {
            statWatchHours.textContent = '0 ساعة';
        }

        const usersCountSpan = document.getElementById('users-count');
        if (usersCountSpan) usersCountSpan.textContent = users.length;

        const reportsCountSpan = document.getElementById('reports-count');
        if (reportsCountSpan) {
            reportsCountSpan.textContent = reports.filter(r => r.status === 'new').length;
        }

        const hasNewReports = reports.filter(r => r.status === 'new').length > 0;
        
        const notifDot = document.getElementById('notif-dot');
        if (notifDot) {
            hasNewReports ? notifDot.classList.add('active') : notifDot.classList.remove('active');
        }
        
        const notifDotMobile = document.getElementById('notif-dot-mobile');
        if (notifDotMobile) {
            hasNewReports ? notifDotMobile.classList.add('active') : notifDotMobile.classList.remove('active');
        }

        this.renderTopUsers();
        this.renderTopMovies();
        this.renderActivity();
        this.loadWatchStats();
        this.drawDailyChart();
    },

    getAllUsers() {
        return JSON.parse(localStorage.getItem('cine_all_users') || '[]');
    },

    getAllReports() {
        return JSON.parse(localStorage.getItem('cine_reports') || '[]');
    },

    renderTopUsers() {
        const container = document.getElementById('top-users');
        if (!container) return;

        let users = this.getAllUsers();
        users.sort((a, b) => (b.watchTime || 0) - (a.watchTime || 0));
        users = users.slice(0, 5);

        const ranks = ['gold', 'silver', 'bronze'];
        container.innerHTML = users.map((user, idx) => {
            const rankClass = idx < 3 ? ranks[idx] : 'normal';
            return `
                <div class="top-item">
                    <div class="top-rank ${rankClass}">${idx + 1}</div>
                    <img src="${user.avatar}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                    <div class="top-info">
                        <div class="top-name">${user.name || 'مستخدم'}</div>
                        <div class="top-meta">${user.zid || ''}</div>
                    </div>
                    <div class="top-value">${user.watchTime || 0}د</div>
                </div>
            `;
        }).join('');
    },

    renderTopMovies() {
        const container = document.getElementById('top-movies');
        if (!container) return;

        const all = [
            ...ContentManager.getMovies(),
            ...ContentManager.getSeries(),
            ...ContentManager.getAnime()
        ];
        
        all.sort(() => Math.random() - 0.5);
        const topItems = all.slice(0, 5);

        const ranks = ['gold', 'silver', 'bronze'];
        container.innerHTML = topItems.map((item, idx) => {
            const rankClass = idx < 3 ? ranks[idx] : 'normal';
            return `
                <div class="top-item">
                    <div class="top-rank ${rankClass}">${idx + 1}</div>
                    <img src="${item.poster}" style="width: 40px; height: 60px; border-radius: 6px; object-fit: cover;">
                    <div class="top-info">
                        <div class="top-name">${item.titleAr}</div>
                        <div class="top-meta">${item.year} • ${item.category}</div>
                    </div>
                    <div class="top-value">${Math.floor(Math.random() * 1000)}👁</div>
                </div>
            `;
        }).join('');
    },

    renderActivity() {
        const container = document.getElementById('activity-list');
        if (!container) return;

        const activities = [
            { icon: '👤', text: 'نظام إدارة المحتوى', time: 'الآن', color: '#6366f1' },
            { icon: '🎬', text: 'يمكنك إضافة أفلام جديدة', time: '', color: '#10b981' },
            { icon: '🚩', text: 'راجع البلاغات الواردة', time: '', color: '#ef4444' },
            { icon: '⭐', text: 'لوحة تحكم الأدمن', time: '', color: '#f59e0b' }
        ];

        container.innerHTML = activities.map(act => `
            <div class="activity-item">
                <div class="activity-icon" style="background: ${act.color}20; color: ${act.color};">${act.icon}</div>
                <div class="activity-text">${act.text}</div>
                <div class="activity-time">${act.time}</div>
            </div>
        `).join('');
    },

    // ========== Watch Statistics ==========
    loadWatchStats() {
        if (typeof Stats === 'undefined') {
            console.warn('Stats not loaded yet');
            return;
        }

        const topContent = Stats.getTopContent(5);
        const allContent = [
            ...ContentManager.getMovies(),
            ...ContentManager.getSeries(),
            ...ContentManager.getAnime()
        ];

        const getTitle = (id) => {
            const found = allContent.find(c => c.id == id);
            return found ? found.titleAr : 'غير معروف';
        };

        let topMoviesHtml = '';
        const ranks = ['gold', 'silver', 'bronze'];
        
        for (let i = 0; i < topContent.length; i++) {
            const item = topContent[i];
            const rankClass = i < 3 ? ranks[i] : 'normal';
            topMoviesHtml += `
                <div class="top-item">
                    <div class="top-rank ${rankClass}">${i + 1}</div>
                    <div class="top-info">
                        <div class="top-name">${getTitle(item.id)}</div>
                        <div class="top-meta">${item.count} مشاهدة</div>
                    </div>
                    <div class="top-value">👁 ${item.count}</div>
                </div>
            `;
        }

        const topMoviesContainer = document.getElementById('top-movies');
        if (topMoviesContainer && topContent.length > 0) {
            topMoviesContainer.innerHTML = topMoviesHtml;
        }

        // أكثر المستخدمين نشاطاً
        const topUsers = Stats.getTopUsers(5);
        const allUsers = this.getAllUsers();

        const getUserName = (zid) => {
            const found = allUsers.find(u => u.zid === zid);
            return found ? found.name : zid.substring(0, 10);
        };

        let topUsersHtml = '';
        for (let i = 0; i < topUsers.length; i++) {
            const user = topUsers[i];
            const rankClass = i < 3 ? ranks[i] : 'normal';
            topUsersHtml += `
                <div class="top-item">
                    <div class="top-rank ${rankClass}">${i + 1}</div>
                    <div class="top-info">
                        <div class="top-name">${getUserName(user.userId)}</div>
                        <div class="top-meta">${user.count} مشاهدة</div>
                    </div>
                    <div class="top-value">🎬 ${user.count}</div>
                </div>
            `;
        }

        const topUsersContainer = document.getElementById('top-users');
        if (topUsersContainer && topUsers.length > 0) {
            topUsersContainer.innerHTML = topUsersHtml;
        }
    },

    drawDailyChart() {
        if (typeof Stats === 'undefined') return;

        const dailyStats = Stats.getDailyStats(7);
        const data = dailyStats.map(d => d.count);

        const canvas = document.getElementById('usersChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const w = canvas.parentElement?.offsetWidth || 400;
        const h = 180;
        canvas.width = w;
        canvas.height = h;

        ctx.clearRect(0, 0, w, h);
        if (data.length === 0) return;

        ctx.beginPath();
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 3;

        const max = Math.max(...data) || 1;
        const step = w / (data.length - 1);

        for (let i = 0; i < data.length; i++) {
            const x = i * step;
            const y = h - (data[i] / max) * (h - 40) - 20;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#6366f140');
        grad.addColorStop(1, '#6366f100');
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fillStyle = grad;
        ctx.fill();
    },

    // ========== Users Management ==========
    loadUsers() {
        const users = this.getAllUsers();
        this.renderDesktopUsers(users);
        this.renderMobileUsers(users);
    },

    renderDesktopUsers(users) {
        const tbody = document.getElementById('users-table-body');
        if (!tbody) return;

        tbody.innerHTML = users.map(u => `
            <tr>
                <td><span class="user-zid">${u.zid}</span></td>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <img src="${u.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                        <span style="font-weight: 600;">${u.name}</span>
                    </div>
                </td>
                <td>${new Date(u.joined).toLocaleDateString('ar-SA')}</td>
                <td>${u.watchTime || 0} د</td>
                <td>${u.moviesWatched || 0}</td>
                <td><span class="badge ${u.status}">${u.status === 'active' ? '✓ نشط' : '✗ محظور'}</span></td>
                <td>
                    <button class="btn-icon view" onclick="Control.viewUser('${u.zid}')" title="عرض">👁</button>
                    <button class="btn-icon ban" onclick="Control.quickBan('${u.zid}')" title="${u.status === 'active' ? 'حظر' : 'فك حظر'}">${u.status === 'active' ? '🚫' : '✓'}</button>
                    <button class="btn-icon delete" onclick="Control.quickDelete('${u.zid}')" title="حذف">🗑</button>
                </td>
            </tr>
        `).join('');
    },

    renderMobileUsers(users) {
        const container = document.getElementById('mobile-users-list');
        if (!container) return;

        container.innerHTML = users.map((u, idx) => `
            <div class="mobile-user-card" id="mobile-user-${idx}">
                <div class="mobile-user-header" onclick="Control.toggleMobileUser(${idx})">
                    <img src="${u.avatar}" class="mobile-user-avatar">
                    <div class="mobile-user-info">
                        <div class="mobile-user-name">${u.name}</div>
                        <div class="mobile-user-zid">${u.zid}</div>
                    </div>
                    <button class="mobile-toggle-btn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
                    </button>
                </div>
                <div class="mobile-user-body">
                    <div class="mobile-user-stats">
                        <div class="stat"><span>${u.watchTime || 0}د</span><label>مشاهدة</label></div>
                        <div class="stat"><span>${u.moviesWatched || 0}</span><label>فيلم</label></div>
                        <div class="stat"><span class="${u.status}">${u.status === 'active' ? 'نشط' : 'محظور'}</span><label>الحالة</label></div>
                    </div>
                    <div class="mobile-user-actions">
                        <button class="btn-view" onclick="Control.viewUser('${u.zid}')">عرض التفاصيل</button>
                        <button class="btn-ban" onclick="Control.quickBan('${u.zid}')">${u.status === 'active' ? 'حظر' : 'فك حظر'}</button>
                        <button class="btn-delete" onclick="Control.quickDelete('${u.zid}')">حذف</button>
                    </div>
                </div>
            </div>
        `).join('');
    },

    toggleMobileUser(idx) {
        const card = document.getElementById(`mobile-user-${idx}`);
        if (card) card.classList.toggle('expanded');
    },

    searchUsers() {
        const input = document.getElementById('search-users');
        const query = input?.value.toLowerCase() || '';
        const users = this.getAllUsers().filter(u => 
            u.name.toLowerCase().includes(query) || u.zid.toLowerCase().includes(query)
        );
        this.renderDesktopUsers(users);
        this.renderMobileUsers(users);
    },

    viewUser(zid) {
        const user = this.getAllUsers().find(u => u.zid === zid);
        if (!user) return;
        
        this.currentUser = user;

        const modalUserAvatar = document.getElementById('modal-user-avatar');
        if (modalUserAvatar) modalUserAvatar.src = user.avatar;

        const modalUserName = document.getElementById('modal-user-name');
        if (modalUserName) modalUserName.textContent = user.name;

        const modalUserZid = document.getElementById('modal-user-zid');
        if (modalUserZid) modalUserZid.textContent = user.zid;

        const modalUserTime = document.getElementById('modal-user-time');
        if (modalUserTime) modalUserTime.textContent = user.watchTime || 0;

        const modalUserMovies = document.getElementById('modal-user-movies');
        if (modalUserMovies) modalUserMovies.textContent = user.moviesWatched || 0;

        const modalUserReports = document.getElementById('modal-user-reports');
        if (modalUserReports) {
            modalUserReports.textContent = this.getAllReports().filter(r => r.zid === zid).length;
        }

        const banText = document.getElementById('ban-text');
        if (banText) {
            banText.textContent = user.status === 'banned' ? 'فك الحظر' : 'حظر المستخدم';
        }

        const userModal = document.getElementById('user-modal');
        if (userModal) userModal.classList.add('active');
    },

    closeUserModal() {
        const userModal = document.getElementById('user-modal');
        if (userModal) userModal.classList.remove('active');
    },

    quickBan(zid) {
        const users = this.getAllUsers();
        const user = users.find(u => u.zid === zid);
        if (user) {
            user.status = user.status === 'banned' ? 'active' : 'banned';
            localStorage.setItem('cine_all_users', JSON.stringify(users));
            this.showToast(user.status === 'banned' ? 'تم الحظر' : 'تم فك الحظر');
            this.loadUsers();
        }
    },

    quickDelete(zid) {
        if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;
        const users = this.getAllUsers().filter(u => u.zid !== zid);
        localStorage.setItem('cine_all_users', JSON.stringify(users));
        this.showToast('تم حذف المستخدم');
        this.loadUsers();
    },

    toggleBan() {
        if (this.currentUser) this.quickBan(this.currentUser.zid);
        this.closeUserModal();
    },

    deleteUser() {
        if (this.currentUser) this.quickDelete(this.currentUser.zid);
        this.closeUserModal();
    },

    sendMessage() {
        const textarea = document.getElementById('admin-message-text');
        const text = textarea?.value || '';
        if (!text.trim()) return;

        const messages = JSON.parse(localStorage.getItem('cine_messages') || '[]');
        messages.push({
            id: Date.now(),
            userId: this.currentUser?.zid || 'admin',
            userName: this.currentUser?.name || 'الإدارة',
            message: text,
            date: new Date().toISOString(),
            read: false
        });
        localStorage.setItem('cine_messages', JSON.stringify(messages));

        this.showToast('تم إرسال الرسالة');
        if (textarea) textarea.value = '';
    },

    // ========== Reports ==========
    loadReports() {
        const reports = this.getAllReports();
        this.updateReportStats(reports);
        this.renderReports(reports);
    },

    updateReportStats(reports) {
        const reportTotal = document.getElementById('report-total');
        if (reportTotal) reportTotal.textContent = reports.length;

        const reportNew = document.getElementById('report-new');
        if (reportNew) reportNew.textContent = reports.filter(r => r.status === 'new').length;

        const reportBroken = document.getElementById('report-broken');
        if (reportBroken) reportBroken.textContent = reports.filter(r => r.type === 'broken').length;

        const reportRequest = document.getElementById('report-request');
        if (reportRequest) reportRequest.textContent = reports.filter(r => r.type === 'request').length;
    },

    renderReports(reports) {
        const container = document.getElementById('reports-grid');
        if (!container) return;

        let filteredReports = reports;
        if (this.currentReportFilter !== 'all') {
            filteredReports = reports.filter(r => r.status === this.currentReportFilter);
        }

        if (filteredReports.length === 0) {
            container.innerHTML = '<div class="empty-state">لا توجد بلاغات</div>';
            return;
        }

        const types = {
            broken: { icon: '🔗', text: 'رابط لا يعمل', color: '#ef4444' },
            quality: { icon: '📉', text: 'جودة منخفضة', color: '#f59e0b' },
            suggestion: { icon: '💡', text: 'اقتراح', color: '#6366f1' },
            request: { icon: '🎬', text: 'طلب إضافة', color: '#10b981' }
        };

        container.innerHTML = filteredReports.map(r => {
            const t = types[r.type] || types.broken;
            return `
                <div class="report-card">
                    <div class="report-header">
                        <span class="report-type" style="background: ${t.color}20; color: ${t.color};">${t.icon} ${t.text}</span>
                        <span class="report-status ${r.status}">${r.status === 'new' ? 'جديد' : 'تمت المعالجة'}</span>
                    </div>
                    <div class="report-body">
                        <p>${r.text}</p>
                        <div class="report-meta">
                            <span>بواسطة: ${r.user || 'Unknown'}</span>
                            <span>${new Date(r.date).toLocaleDateString('ar-SA')}</span>
                        </div>
                    </div>
                    <div class="report-actions">
                        ${r.status === 'new' ? `<button class="btn-primary" onclick="Control.resolveReport(${r.id})">تمت المعالجة</button>` : ''}
                        <button class="btn-secondary" onclick="Control.deleteReport(${r.id})">حذف</button>
                    </div>
                </div>
            `;
        }).join('');
    },

    filterReports(filter) {
        this.currentReportFilter = filter;
        const btns = document.querySelectorAll('#section-reports .filter-btn');
        btns.forEach(b => b.classList.remove('active'));
        if (event?.target) event.target.classList.add('active');
        this.loadReports();
    },

    resolveReport(id) {
        const reports = this.getAllReports();
        const r = reports.find(x => x.id === id);
        if (r) {
            r.status = 'resolved';
            localStorage.setItem('cine_reports', JSON.stringify(reports));
            this.loadReports();
            this.loadDashboardData();
        }
    },

    deleteReport(id) {
        if (!confirm('حذف البلاغ؟')) return;
        const reports = this.getAllReports().filter(r => r.id !== id);
        localStorage.setItem('cine_reports', JSON.stringify(reports));
        this.loadReports();
        this.loadDashboardData();
    },

    // ========== Content Management ==========
    loadContent() {
        const container = document.getElementById('content-grid');
        if (!container) return;

        let items = [];
        
        if (this.currentContentFilter === 'all' || this.currentContentFilter === 'movies') {
            items.push(...ContentManager.getMovies().map(m => ({ ...m, type: 'movies', icon: '🎬' })));
        }
        if (this.currentContentFilter === 'all' || this.currentContentFilter === 'series') {
            items.push(...ContentManager.getSeries().map(s => ({ ...s, type: 'series', icon: '📺' })));
        }
        if (this.currentContentFilter === 'all' || this.currentContentFilter === 'anime') {
            items.push(...ContentManager.getAnime().map(a => ({ ...a, type: 'anime', icon: '🎌' })));
        }

        container.innerHTML = items.map(item => `
            <div class="content-card">
                <div class="content-poster">
                    <img src="${item.poster}" onerror="this.src='https://via.placeholder.com/200x300?text=No+Image'">
                    <span class="content-type-icon">${item.icon}</span>
                    <div class="content-actions-overlay">
                        <button onclick="Control.editContent('${item.type}', ${item.id})" title="تعديل">✏️</button>
                        <button onclick="Control.deleteContent('${item.type}', ${item.id})" title="حذف">🗑️</button>
                    </div>
                </div>
                <div class="content-info">
                    <h3>${item.titleAr}</h3>
                    <div class="content-meta">
                        <span>${item.year}</span>
                        <span>•</span>
                        <span>${item.category}</span>
                    </div>
                    <div class="content-links">
                        ${item.watchLink1 ? '<span class="link-badge active">رابط 1</span>' : '<span class="link-badge">رابط 1</span>'}
                        ${item.watchLink2 ? '<span class="link-badge active">رابط 2</span>' : '<span class="link-badge">رابط 2</span>'}
                    </div>
                </div>
            </div>
        `).join('');
    },

    filterContent(type, btn) {
        this.currentContentFilter = type;
        const btns = document.querySelectorAll('.content-filters .filter-btn');
        btns.forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        this.loadContent();
    },

    openContentModal() {
        const form = document.getElementById('content-form');
        if (form) form.reset();

        const contentId = document.getElementById('content-id');
        if (contentId) contentId.value = '';

        const editType = document.getElementById('content-edit-type');
        if (editType) editType.value = '';

        const modalTitle = document.getElementById('content-modal-title');
        if (modalTitle) modalTitle.textContent = 'إضافة محتوى جديد';

        const contentType = document.getElementById('content-type');
        if (contentType) contentType.disabled = false;

        this.switchPosterTab('url');

        const contentModal = document.getElementById('content-modal');
        if (contentModal) contentModal.classList.add('active');
    },

    closeContentModal() {
        const contentModal = document.getElementById('content-modal');
        if (contentModal) contentModal.classList.remove('active');
    },

    editContent(type, id) {
        const item = ContentManager.getItem(type, id);
        if (!item) return;

        const contentId = document.getElementById('content-id');
        if (contentId) contentId.value = id;

        const editType = document.getElementById('content-edit-type');
        if (editType) editType.value = type;

        const contentType = document.getElementById('content-type');
        if (contentType) {
            contentType.value = type;
            contentType.disabled = true;
        }

        const contentTitle = document.getElementById('content-title');
        if (contentTitle) contentTitle.value = item.titleAr;

        const contentYear = document.getElementById('content-year');
        if (contentYear) contentYear.value = item.year;

        const contentCategory = document.getElementById('content-category');
        if (contentCategory) contentCategory.value = item.category;

        const contentPoster = document.getElementById('content-poster');
        if (contentPoster) contentPoster.value = item.poster;

        const contentDuration = document.getElementById('content-duration');
        if (contentDuration) contentDuration.value = item.duration || item.episodes || '';

        const contentRating = document.getElementById('content-rating');
        if (contentRating) contentRating.value = item.rating || '';

        const contentLink1 = document.getElementById('content-link1');
        if (contentLink1) contentLink1.value = item.watchLink1 || '';

        const contentLink2 = document.getElementById('content-link2');
        if (contentLink2) contentLink2.value = item.watchLink2 || '';

        const contentDescription = document.getElementById('content-description');
        if (contentDescription) contentDescription.value = item.description || '';

        const modalTitle = document.getElementById('content-modal-title');
        if (modalTitle) modalTitle.textContent = 'تعديل المحتوى';

        const contentModal = document.getElementById('content-modal');
        if (contentModal) contentModal.classList.add('active');
    },

    saveContent(e) {
        e.preventDefault();

        const id = document.getElementById('content-id').value;
        const editType = document.getElementById('content-edit-type');
        const type = id ? (editType?.value || '') : document.getElementById('content-type').value;

        const posterValue = document.getElementById('content-poster').value;
        if (posterValue && posterValue.startsWith('data:image') && posterValue.length > 50000) {
            this.showToast('⚠️ حجم الصورة كبير جداً! استخدم رابط خارجي بدلاً من الرفع');
            return;
        }

        const data = {
            titleAr: document.getElementById('content-title').value,
            year: parseInt(document.getElementById('content-year').value),
            category: document.getElementById('content-category').value,
            poster: posterValue,
            rating: document.getElementById('content-rating').value,
            watchLink1: document.getElementById('content-link1').value,
            watchLink2: document.getElementById('content-link2').value,
            description: document.getElementById('content-description').value
        };

        const duration = document.getElementById('content-duration').value;
        if (type === 'movies') data.duration = duration;
        else data.episodes = duration;

        if (id) {
            ContentManager.updateContent(type, parseInt(id), data);
            this.showToast('تم تحديث المحتوى');
        } else {
            ContentManager.addContent(type, data);
            this.showToast('تم إضافة المحتوى');
        }

        if (typeof Notifications !== 'undefined') {
            Notifications.notifyNewContent(data);
        }

        this.closeContentModal();
        this.loadContent();
        this.loadDashboardData();
    },

    deleteContent(type, id) {
        if (!confirm('حذف هذا المحتوى؟')) return;
        ContentManager.deleteContent(type, id);
        this.showToast('تم الحذف');
        this.loadContent();
        this.loadDashboardData();
    },

    switchPosterTab(tab) {
        const tabs = document.querySelectorAll('.poster-tab');
        tabs.forEach(t => t.classList.remove('active'));
        if (event?.target) event.target.classList.add('active');

        const urlBox = document.getElementById('poster-url-box');
        const fileBox = document.getElementById('poster-file-box');

        if (tab === 'url') {
            if (urlBox) urlBox.style.display = 'block';
            if (fileBox) fileBox.style.display = 'none';
        } else {
            if (urlBox) urlBox.style.display = 'none';
            if (fileBox) fileBox.style.display = 'block';
        }
    },

    handlePosterUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 500 * 1024) {
            this.showToast('حجم الملف كبير جداً (الحد 500KB)');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const posterInput = document.getElementById('content-poster');
            if (posterInput) posterInput.value = event.target?.result;

            const previewImg = document.getElementById('poster-preview-img');
            if (previewImg) {
                previewImg.src = event.target?.result;
                previewImg.style.display = 'block';
            }

            this.showToast('⚠️ يفضل استخدام روابط صور خارجية بدلاً من الرفع المحلي');
        };
        reader.readAsDataURL(file);
    },

    onContentTypeChange() {
        const type = document.getElementById('content-type').value;
        const label = document.getElementById('duration-label');
        if (label) label.textContent = type === 'movies' ? 'المدة' : 'عدد الحلقات';
    },

    // ========== Analytics ==========
    loadAnalytics() {
        const usersCount = document.getElementById('chart-users-value');
        if (usersCount) usersCount.textContent = this.getAllUsers().length;

        const watchValue = document.getElementById('chart-watch-value');
        if (watchValue && typeof Stats !== 'undefined') {
            watchValue.textContent = `${Stats.getTotalWatchHours()} ساعة`;
        }

        const contentValue = document.getElementById('chart-content-value');
        if (contentValue) {
            contentValue.textContent = ContentManager.getMovies().length + ContentManager.getSeries().length + ContentManager.getAnime().length;
        }

        this.drawChart('usersChart', [65, 78, 90, 85, 95, 110, 125], '#6366f1');
        this.drawChart('watchChart', [120, 150, 180, 170, 200, 220, 250], '#10b981');
        this.drawMultiChart('contentChart');
    },

    setAnalyticsPeriod(period) {
        const btns = document.querySelectorAll('.date-range .filter-btn');
        btns.forEach(b => b.classList.remove('active'));
        if (event?.target) event.target.classList.add('active');
        this.loadAnalytics();
    },

    drawChart(canvasId, data, color) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const w = canvas.parentElement?.offsetWidth || 400;
        const h = 200;
        canvas.width = w;
        canvas.height = h;

        ctx.clearRect(0, 0, w, h);
        if (data.length === 0) return;

        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;

        const max = Math.max(...data) || 1;
        const step = w / (data.length - 1);

        for (let i = 0; i < data.length; i++) {
            const x = i * step;
            const y = h - (data[i] / max) * (h - 40) - 20;
            if (i === 0) ctx.moveTo(x, y);
            else {
                const prevX = (i - 1) * step;
                const prevY = h - (data[i - 1] / max) * (h - 40) - 20;
                const cpX = (prevX + x) / 2;
                ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
            }
        }
        ctx.stroke();

        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `${color}40`);
        grad.addColorStop(1, `${color}00`);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fillStyle = grad;
        ctx.fill();
    },

    drawMultiChart(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const w = canvas.parentElement?.offsetWidth || 400;
        const h = 200;
        canvas.width = w;
        canvas.height = h;

        const drawLine = (data, color) => {
            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            const step = w / (data.length - 1);
            const max = 10;
            for (let i = 0; i < data.length; i++) {
                const x = i * step;
                const y = h - (data[i] / max) * (h - 40) - 20;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        };

        drawLine([2, 3, 1, 4, 3, 5, 4], '#6366f1');
        drawLine([1, 2, 3, 2, 4, 3, 5], '#10b981');
        drawLine([3, 1, 2, 3, 2, 4, 3], '#f59e0b');
    },

    // ========== Ads ==========
    loadAds() {
        const ads = JSON.parse(localStorage.getItem('cine_ads') || '{}');
        for (let i = 1; i <= 3; i++) {
            const checkbox = document.getElementById(`ad-${i}-active`);
            const code = document.getElementById(`ad-${i}-code`);
            if (checkbox) checkbox.checked = ads[`slot${i}`] || false;
            if (code) code.value = ads[`code${i}`] || '';
            this.updateAdStatus(i);
        }
    },

    toggleAdPreview(slot) {
        const checkbox = document.getElementById(`ad-${slot}-active`);
        const preview = document.getElementById(`ad-preview-${slot}`);
        if (checkbox && preview) {
            checkbox.checked ? preview.classList.add('active') : preview.classList.remove('active');
        }
        this.updateAdStatus(slot);
    },

    updateAdStatus(slot) {
        const checkbox = document.getElementById(`ad-${slot}-active`);
        const status = document.getElementById(`ad-${slot}-status`);
        if (status) {
            const isActive = checkbox?.checked || false;
            status.textContent = isActive ? 'مفعل' : 'معطل';
            status.className = `ad-status ${isActive ? 'active' : ''}`;
        }
    },

    saveAllAds() {
        const ads = {};
        for (let i = 1; i <= 3; i++) {
            const checkbox = document.getElementById(`ad-${i}-active`);
            const code = document.getElementById(`ad-${i}-code`);
            ads[`slot${i}`] = checkbox?.checked || false;
            ads[`code${i}`] = code?.value || '';
        }
        localStorage.setItem('cine_ads', JSON.stringify(ads));
        this.showToast('تم حفظ إعدادات الإعلانات');
    },

    // ========== Utilities ==========
    showToast(msg) {
        const toast = document.getElementById('control-toast');
        if (toast) {
            toast.textContent = msg;
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 3000);
        } else {
            alert(msg);
        }
    },

    refreshData() {
        this.loadDashboardData();
        if (this.currentSection === 'users') this.loadUsers();
        if (this.currentSection === 'reports') this.loadReports();
        if (this.currentSection === 'content') this.loadContent();
        this.showToast('تم تحديث البيانات');
    },

    toggleNotifications() {
        this.switchSection('reports');
    },

    logout() {
        if (confirm('تسجيل الخروج من لوحة التحكم؟')) {
            if (typeof AdminAuth !== 'undefined') {
                AdminAuth.destroySession();
            }
            window.location.href = 'cine.html';
        }
    },

    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeUserModal();
                this.closeContentModal();
                this.closeSidebar();
            }
        });
    },

    startRealtimeUpdates() {
        setInterval(() => this.loadDashboardData(), 30000);
    }
};

// نقطة الدخول الوحيدة: بعد تحميل الصفحة، يتم استدعاء Control.init().
// لكن يجب أن يكون ذلك تحت إشراف AdminAuth (لن يتم استدعاؤه مباشرة).
// بدلاً من استدعائه هنا، نترك Auth.js هو من يستدعيه بعد نجاح المصادقة.
// وللتأكد من عدم استدعائه مرتين، نضيف علامة.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // لا نستدعي Control.init() هنا، بل نتركه لـ Auth.js
        console.log('Control.js loaded, waiting for Auth to initialize');
    });
} else {
    console.log('Control.js loaded, waiting for Auth to initialize');
}