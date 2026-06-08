// auth.js - CINE LINK Admin Authentication (Safe Version)

(() => {
    'use strict';

    const AdminAuth = {
        SECRET_CODE: '//zizo<*_*>cine//',
        SESSION_KEY: 'admin_session_active',

        hasActiveSession() {
            return sessionStorage.getItem(this.SESSION_KEY) === 'true';
        },

        createSession() {
            sessionStorage.setItem(this.SESSION_KEY, 'true');
            sessionStorage.setItem('admin_session_start', Date.now().toString());
        },

        destroySession() {
            sessionStorage.removeItem(this.SESSION_KEY);
            sessionStorage.removeItem('admin_session_start');
        },

        verifyCode(input = '') {
            return input.trim() === this.SECRET_CODE;
        },

        showError(message) {
            const errorBox = document.getElementById('auth-error');

            if (errorBox) {
                errorBox.textContent = message;
                errorBox.style.display = 'block';
            }
        },

        removeAuthScreen() {
            document.getElementById('admin-auth-screen')?.remove();
        },

        showDashboard() {
            document.body.classList.add('admin-authenticated');

            document
                .querySelectorAll('aside, main, .control-sidebar, .control-main')
                .forEach(el => {
                    el.style.display = '';
                });
        },

        hideDashboard() {
            document
                .querySelectorAll('aside, main, .control-sidebar, .control-main')
                .forEach(el => {
                    el.style.display = 'none';
                });
        },

        showAuthScreen() {
            this.hideDashboard();

            this.removeAuthScreen();

            const html = `
                <div id="admin-auth-screen"
                    style="
                        position:fixed;
                        inset:0;
                        z-index:999999;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        background:#0a0a0f;
                        padding:20px;
                    ">
                    
                    <div style="
                        width:100%;
                        max-width:420px;
                        background:#111827;
                        border:1px solid rgba(255,255,255,.08);
                        border-radius:20px;
                        padding:30px;
                        text-align:center;
                        color:#fff;
                    ">
                        <h2 style="margin-bottom:10px">
                            🔐 لوحة التحكم
                        </h2>

                        <p style="
                            color:#94a3b8;
                            margin-bottom:20px;
                        ">
                            أدخل كود الدخول
                        </p>

                        <input
                            id="admin-code-input"
                            type="password"
                            autocomplete="off"
                            placeholder="Admin Code"
                            style="
                                width:100%;
                                padding:14px;
                                border-radius:12px;
                                border:1px solid #374151;
                                background:#0f172a;
                                color:#fff;
                                text-align:center;
                                direction:ltr;
                                margin-bottom:12px;
                            "
                        >

                        <button
                            id="admin-auth-btn"
                            style="
                                width:100%;
                                padding:14px;
                                border:none;
                                border-radius:12px;
                                cursor:pointer;
                                background:#4f46e5;
                                color:white;
                                font-weight:700;
                            "
                        >
                            دخول
                        </button>

                        <div
                            id="auth-error"
                            style="
                                display:none;
                                color:#ef4444;
                                margin-top:12px;
                                font-size:14px;
                            "
                        ></div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', html);

            const input = document.getElementById('admin-code-input');
            const btn = document.getElementById('admin-auth-btn');

            input?.focus();

            btn?.addEventListener('click', () => this.handleAuth());

            input?.addEventListener('keydown', e => {
                if (e.key === 'Enter') {
                    this.handleAuth();
                }
            });
        },

        async handleAuth() {
            const input = document.getElementById('admin-code-input');

            const code = input?.value || '';

            if (!this.verifyCode(code)) {
                this.showError('الكود غير صحيح');
                return;
            }

            this.createSession();

            this.removeAuthScreen();
            this.showDashboard();

            if (typeof Control === 'undefined') {
                this.showFatalError(
                    'حدث خطأ في تحميل لوحة التحكم، حاول تحديث الصفحة'
                );
                return;
            }

            const ok = await Control.init();

            if (!ok) {
                this.showFatalError(
                    'حدث خطأ في تحميل البيانات، حاول تحديث الصفحة'
                );
            }
        },

        showFatalError(message) {
            document.body.innerHTML = `
                <div style="
                    min-height:100vh;
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    background:#0a0a0f;
                    color:white;
                    padding:20px;
                    text-align:center;
                ">
                    <div>
                        <h2>⚠️ خطأ</h2>
                        <p>${message}</p>
                        <button
                            onclick="location.reload()"
                            style="
                                margin-top:15px;
                                padding:12px 20px;
                                border:none;
                                border-radius:10px;
                                background:#4f46e5;
                                color:white;
                                cursor:pointer;
                            "
                        >
                            تحديث الصفحة
                        </button>
                    </div>
                </div>
            `;
        },

        async checkAccess() {
            if (this.hasActiveSession()) {
                this.showDashboard();

                if (typeof Control === 'undefined') {
                    this.showFatalError(
                        'حدث خطأ في تحميل لوحة التحكم'
                    );
                    return;
                }

                const ok = await Control.init();

                if (!ok) {
                    this.showFatalError(
                        'حدث خطأ في تحميل البيانات، حاول تحديث الصفحة'
                    );
                }

                return;
            }

            this.showAuthScreen();
        }
    };

    window.AdminAuth = AdminAuth;
})();