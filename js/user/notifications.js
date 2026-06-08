// notifications.js - نظام الإشعارات الفورية

const Notifications = {
    lastCheck: null,
    checkInterval: null,
    notificationSound: null,
    
    init: function() {
        // استعادة آخر وقت فحص
        this.lastCheck = localStorage.getItem('notif_last_check') || new Date().toISOString();
        
        // بدء الفحص الدوري كل 30 ثانية
        this.startPolling();
        
        // إضافة أيقونة الإشعارات في الواجهة
        this.addNotificationBell();
    },
    
    startPolling: function() {
        var self = this;
        this.checkInterval = setInterval(function() {
            self.checkForUpdates();
        }, 30000); // كل 30 ثانية
    },
    
    checkForUpdates: function() {
        var self = this;
        var newNotifications = [];
        
        // 1. التحقق من المحتوى الجديد
        var newContent = this.checkNewContent();
        if (newContent.length > 0) {
            newNotifications.push({
                type: 'content',
                title: '🎬 محتوى جديد!',
                message: 'تم إضافة ' + newContent.length + ' محتوى جديد',
                data: newContent
            });
        }
        
        // 2. التحقق من ردود البلاغات
        var newReplies = this.checkReportReplies();
        if (newReplies.length > 0) {
            newNotifications.push({
                type: 'report',
                title: '📢 رد على بلاغك',
                message: 'تم الرد على ' + newReplies.length + ' من بلاغاتك',
                data: newReplies
            });
        }
        
        // 3. التحقق من الرسائل الجديدة (من messages.js)
        var newMessages = this.checkNewMessages();
        if (newMessages.length > 0) {
            newNotifications.push({
                type: 'message',
                title: '📨 رسالة جديدة',
                message: 'لديك ' + newMessages.length + ' رسالة جديدة من الإدارة',
                data: newMessages
            });
        }
        
        // عرض الإشعارات
        if (newNotifications.length > 0) {
            this.showNotifications(newNotifications);
            this.updateNotificationBadge(newNotifications.length);
        }
        
        // تحديث وقت آخر فحص
        this.lastCheck = new Date().toISOString();
        localStorage.setItem('notif_last_check', this.lastCheck);
    },
    
    checkNewContent: function() {
        // جلب كل المحتوى
        var allContent = [
            ...ContentManager.getMovies(),
            ...ContentManager.getSeries(),
            ...ContentManager.getAnime()
        ];
        
        // المحتوى المضاف بعد آخر فحص
        var newContent = allContent.filter(function(item) {
            return item.addedAt && item.addedAt > Notifications.lastCheck;
        });
        
        return newContent;
    },
    
    checkReportReplies: function() {
        var allReports = JSON.parse(localStorage.getItem('cine_reports') || '[]');
        var userZID = Storage.getZID();
        
        // بلاغات المستخدم التي تم الرد عليها بعد آخر فحص
        var myReports = allReports.filter(function(r) {
            return r.zid === userZID && r.repliedAt && r.repliedAt > Notifications.lastCheck;
        });
        
        return myReports;
    },
    
    checkNewMessages: function() {
        var allMessages = JSON.parse(localStorage.getItem('cine_messages') || '[]');
        var userZID = Storage.getZID();
        
        var newMessages = allMessages.filter(function(m) {
            return m.userId === userZID && m.createdAt && m.createdAt > Notifications.lastCheck && !m.read;
        });
        
        return newMessages;
    },
    
    showNotifications: function(notifications) {
        for (var i = 0; i < notifications.length; i++) {
            var n = notifications[i];
            this.showToast(n.title + ': ' + n.message);
            this.playSound();
        }
        
        // تخزين الإشعارات في localStorage لعرضها في مركز الإشعارات
        var savedNotifs = JSON.parse(localStorage.getItem('cine_notifications') || '[]');
        savedNotifs.unshift(...notifications);
        // الاحتفاظ بآخر 20 إشعار فقط
        if (savedNotifs.length > 20) savedNotifs = savedNotifs.slice(0, 20);
        localStorage.setItem('cine_notifications', JSON.stringify(savedNotifs));
    },
    
    showToast: function(message) {
        var toast = document.getElementById('toast');
        var toastMsg = document.getElementById('toast-message');
        if (toast && toastMsg) {
            toastMsg.textContent = message;
            toast.classList.add('show');
            setTimeout(function() { toast.classList.remove('show'); }, 5000);
        } else {
            alert(message);
        }
    },
    
    playSound: function() {
        // صوت إشعار بسيط (اختياري)
        try {
            var audio = new Audio('data:audio/wav;base64,U3RlYWx0aCBzb3VuZ...');
            audio.volume = 0.3;
            audio.play().catch(function(e) { console.log('Sound not supported'); });
        } catch(e) { console.log('Sound error'); }
    },
    
    updateNotificationBadge: function(count) {
        var badge = document.getElementById('notification-badge');
        var bell = document.getElementById('notification-bell');
        
        if (badge) {
            if (count > 0) {
                badge.textContent = count > 9 ? '9+' : count;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
        
        // تغيير لون الجرس
        if (bell) {
            if (count > 0) {
                bell.style.color = '#ef4444';
            } else {
                bell.style.color = '';
            }
        }
    },
    
    addNotificationBell: function() {
        // البحث عن مكان إضافة الجرس (مثلاً بجانب اسم المستخدم)
        var navFooter = document.querySelector('.nav-footer');
        if (navFooter && !document.getElementById('notification-bell')) {
            var bellHTML = `
                <button id="notification-bell" class="nav-item" onclick="Notifications.openCenter()" style="position: relative; margin-bottom: 0.5rem;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 22px;">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                    <span>الإشعارات</span>
                    <span id="notification-badge" style="position: absolute; top: 0; right: 30px; background: #ef4444; color: white; font-size: 0.7rem; padding: 0.15rem 0.4rem; border-radius: 20px; display: none;">0</span>
                </button>
            `;
            navFooter.insertAdjacentHTML('afterbegin', bellHTML);
        }
    },
    
    openCenter: function() {
        // فتح مركز الإشعارات
        var notifs = JSON.parse(localStorage.getItem('cine_notifications') || '[]');
        var message = '📬 مركز الإشعارات\n\n';
        if (notifs.length === 0) {
            message += 'لا توجد إشعارات جديدة';
        } else {
            for (var i = 0; i < notifs.length; i++) {
                message += '• ' + notifs[i].title + ': ' + notifs[i].message + '\n';
            }
        }
        alert(message);
    },
    
    // عند إضافة محتوى جديد من الداشبورد
    notifyNewContent: function(contentItem) {
        var allContent = JSON.parse(localStorage.getItem('cine_all_content_notify') || '[]');
        contentItem.addedAt = new Date().toISOString();
        allContent.push(contentItem);
        localStorage.setItem('cine_all_content_notify', JSON.stringify(allContent));
        
        // إشعار فوري للمستخدمين الحاليين
        this.showToast('🎬 تم إضافة ' + contentItem.titleAr + ' إلى المكتبة!');
    },
    
    // عند الرد على بلاغ
    replyToReport: function(reportId, replyText) {
        var reports = JSON.parse(localStorage.getItem('cine_reports') || '[]');
        var report = reports.find(function(r) { return r.id == reportId; });
        if (report) {
            report.reply = replyText;
            report.repliedAt = new Date().toISOString();
            localStorage.setItem('cine_reports', JSON.stringify(reports));
            
            // إشعار للمستخدم
            this.showToast('📢 تم الرد على بلاغك: ' + replyText.substring(0, 50));
        }
    }
};

// تشغيل نظام الإشعارات
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { Notifications.init(); });
} else {
    Notifications.init();
}

window.Notifications = Notifications;