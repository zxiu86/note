/**
 * Messages System - عرض رسائل الأدمن للمستخدم
 */

// messages.js - نظام الرسائل

const Messages = {
    container: null,
    
    init: function() {
        this.container = document.getElementById('messages-container');
        if (!this.container) return;
        this.loadMessages();
    },
    
    loadMessages: function() {
        // تأكد أن Storage موجود
        if (typeof Storage === 'undefined' || !Storage.getUser) {
            console.warn('Storage not ready yet');
            setTimeout(function() { Messages.loadMessages(); }, 500);
            return;
        }
        
        var allMessages = JSON.parse(localStorage.getItem('cine_messages') || '[]');
        var currentUser = Storage.getUser();
        var currentZID = Storage.getZID();
        
        var myMessages = allMessages.filter(function(m) {
            return m.userId === currentZID || !m.userId;
        });
        
    }
};
        
        // تحديث العدد غير المقروء
        var unreadCount = myMessages.filter(m => !m.read).length;
        var unreadSpan = document.getElementById('unread-count');
        if (unreadSpan) {
            unreadSpan.textContent = unreadCount + ' غير مقروء';
            if (unreadCount > 0) {
                unreadSpan.style.color = '#ef4444';
                unreadSpan.style.fontWeight = 'bold';
            } else {
                unreadSpan.style.color = '#64748b';
            }
        }
        
        // إظهار أيقونة إشعار في الهيدر
        this.updateNotificationBadge(unreadCount);
        
        if (myMessages.length === 0) {
            this.container.innerHTML = `
                <div style="text-align: center; padding: 2rem; background: var(--bg-tertiary); border-radius: 16px;">
                    <div style="font-size: 2rem;">📭</div>
                    <p style="color: var(--text-muted); margin-top: 0.5rem;">لا توجد رسائل حالياً</p>
                </div>
            `;
            return;
        }
        
        // عرض الرسائل (الأحدث أولاً)
        myMessages.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        this.container.innerHTML = myMessages.map(msg => `
            <div class="message-card ${msg.read ? 'read' : 'unread'}" data-id="${msg.id}" style="background: var(--bg-tertiary); border-radius: 12px; padding: 1rem; border-right: 3px solid ${msg.read ? 'transparent' : '#6366f1'}; transition: all 0.3s;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem;">
                    <div style="flex: 1;">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                            <span style="background: #6366f1; width: 8px; height: 8px; border-radius: 50%; display: ${msg.read ? 'none' : 'inline-block'};"></span>
                            <span style="font-weight: 700; font-size: 0.85rem; color: #6366f1;">📢 من الإدارة</span>
                            <span style="font-size: 0.7rem; color: var(--text-muted);">${this.formatDate(msg.date)}</span>
                        </div>
                        <p style="font-size: 0.95rem; line-height: 1.5; margin: 0;">${msg.message}</p>
                    </div>
                    ${!msg.read ? `<button onclick="Messages.markAsRead(${msg.id})" style="background: transparent; border: none; color: #6366f1; cursor: pointer; font-size: 0.8rem;">✓ قرأت</button>` : ''}
                </div>
            </div>
        `).join('');
    },
    
    formatDate: function(dateStr) {
        var date = new Date(dateStr);
        var now = new Date();
        var diff = Math.floor((now - date) / 1000 / 60); // minutes
        
        if (diff < 1) return 'الآن';
        if (diff < 60) return `منذ ${diff} دقيقة`;
        if (diff < 1440) return `منذ ${Math.floor(diff / 60)} ساعة`;
        return date.toLocaleDateString('ar-SA');
    },
    
    markAsRead: function(id) {
        var allMessages = JSON.parse(localStorage.getItem('cine_messages') || '[]');
        var msg = allMessages.find(m => m.id === id);
        if (msg) {
            msg.read = true;
            localStorage.setItem('cine_messages', JSON.stringify(allMessages));
            this.loadMessages();
        }
    },
    
    markAllAsRead: function() {
        var allMessages = JSON.parse(localStorage.getItem('cine_messages') || '[]');
        var currentZID = Storage.getZID();
        allMessages.forEach(msg => {
            if (msg.userId === currentZID) {
                msg.read = true;
            }
        });
        localStorage.setItem('cine_messages', JSON.stringify(allMessages));
        this.loadMessages();
    },
    
    updateNotificationBadge: function(count) {
        // تحديث أيقونة الإشعار في الهيدر إن وجدت
        var notificationDot = document.querySelector('.notification-dot');
        if (notificationDot) {
            if (count > 0) {
                notificationDot.classList.add('active');
                notificationDot.setAttribute('data-count', count);
            } else {
                notificationDot.classList.remove('active');
            }
        }
        
        // تحديث عنوان الصفحة
        if (count > 0) {
            document.title = `(${count}) CINE LINK`;
        } else {
            document.title = 'CINE LINK';
        }
    }
};

// تشغيل نظام الرسائل عند تحميل الصفحة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Messages.init());
} else {
    Messages.init();
}