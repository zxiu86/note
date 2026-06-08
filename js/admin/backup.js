// backup.js - نظام النسخ الاحتياطي والاستعادة

const Backup = {
    // المفاتيح التي سيتم نسخها
    KEYS: [
        'cine_user',
        'cine_zid', 
        'cine_avatar',
        'cine_mylist',
        'cine_movies',
        'cine_series',
        'cine_anime',
        'cine_watch_stats',
        'cine_reports',
        'cine_messages',
        'cine_ads',
        'cine_all_users',
        'cine_theme',
        'cine_welcome_seen'
    ],
    
    // ========== إنشاء نسخة احتياطية ==========
    createBackup: function() {
        var backup = {
            version: '3.0',
            timestamp: new Date().toISOString(),
            data: {}
        };
        
        for (var i = 0; i < this.KEYS.length; i++) {
            var key = this.KEYS[i];
            var value = localStorage.getItem(key);
            if (value !== null) {
                try {
                     backup.data[key] = JSON.parse(value);
                   } catch(e) {
                 backup.data[key] = value; // إذا لم يكن JSON، خزنه كنص
}
            }
        }
        
        // إضافة معلومات إضافية
        backup.metadata = {
            totalUsers: (backup.data.cine_all_users || []).length,
            totalMovies: (backup.data.cine_movies || []).length,
            totalSeries: (backup.data.cine_series || []).length,
            totalAnime: (backup.data.cine_anime || []).length,
            totalStats: (backup.data.cine_watch_stats || []).length,
            backupDate: new Date().toLocaleString('ar-SA')
        };
        
        return backup;
    },
    
    // ========== تصدير النسخة كملف ==========
    exportBackup: function() {
        var backup = this.createBackup();
        var backupStr = JSON.stringify(backup, null, 2);
        var blob = new Blob([backupStr], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        
        var a = document.createElement('a');
        a.href = url;
        a.download = `cine_backup_${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('✅ تم تصدير النسخة الاحتياطية بنجاح');
        return backup;
    },
    
    // ========== استعادة نسخة من ملف ==========
    importBackup: function(file) {
        var self = this;
        var reader = new FileReader();
        
        reader.onload = function(e) {
            try {
                var backup = JSON.parse(e.target.result);
                
                // التحقق من صحة الملف
                if (!backup.version || !backup.data) {
                    throw new Error('ملف غير صالح');
                }
                
                // تأكيد الاستعادة
                if (confirm('⚠️ تحذير: استعادة النسخة ستحل محل جميع البيانات الحالية!\nهل أنت متأكد؟')) {
                    self.restoreBackup(backup);
                }
            } catch (err) {
                self.showToast('❌ خطأ: الملف غير صالح أو تالف');
            }
        };
        
        reader.readAsText(file);
    },
    
    // ========== تنفيذ الاستعادة ==========
    restoreBackup: function(backup) {
        var count = 0;
        
        for (var key in backup.data) {
            if (backup.data.hasOwnProperty(key)) {
                localStorage.setItem(key, JSON.stringify(backup.data[key]));
                count++;
            }
        }
        
        // تحديث CINE_DB بعد الاستعادة
        if (typeof ContentManager !== 'undefined' && ContentManager._syncToGlobal) {
            ContentManager._syncToGlobal();
        }
        
        this.showToast(`✅ تم استعادة ${count} عنصر بنجاح، سيتم إعادة التحميل`);
        
        setTimeout(function() {
            location.reload();
        }, 2000);
    },
    
    // ========== حذف جميع البيانات ==========
    resetAll: function() {
        if (confirm('🚨 تحذير خطير: هذا سيحذف جميع البيانات نهائياً!\nهل أنت متأكد تماماً؟')) {
            if (confirm('تأكيد نهائي: اكتب RESET للتأكيد')) {
                var confirmText = prompt('اكتب RESET للتأكيد النهائي:');
                if (confirmText === 'RESET') {
                    localStorage.clear();
                    this.showToast('🗑️ تم حذف جميع البيانات، سيتم إعادة التحميل');
                    setTimeout(function() { location.reload(); }, 2000);
                }
            }
        }
    },
    
    // ========== جدولة النسخ الاحتياطي التلقائي ==========
    scheduleAutoBackup: function() {
        var lastBackup = localStorage.getItem('cine_last_auto_backup');
        var now = new Date().toISOString();
        
        // كل 24 ساعة
        if (!lastBackup || (new Date() - new Date(lastBackup)) > 24 * 60 * 60 * 1000) {
            var backup = this.createBackup();
            localStorage.setItem('cine_auto_backup', JSON.stringify(backup));
            localStorage.setItem('cine_last_auto_backup', now);
            console.log('📦 تم إنشاء نسخة احتياطية تلقائية');
        }
    },
    
    // ========== فحص مساحة التخزين ==========
    checkStorageSpace: function() {
        var total = 0;
        for (var i = 0; i < localStorage.length; i++) {
            var key = localStorage.key(i);
            var value = localStorage.getItem(key);
            total += (key.length + (value ? value.length : 0));
        }
        
        var usedKB = (total / 1024).toFixed(2);
        var percentUsed = (total / (5 * 1024 * 1024)) * 100; // 5MB حد تقريبي
        
        if (percentUsed > 80) {
            this.showToast(`⚠️ مساحة التخزين: ${usedKB} KB (${percentUsed.toFixed(0)}%) - قم بعمل نسخة احتياطية`);
        }
        
        return { usedKB: usedKB, percentUsed: percentUsed };
    },
    
    // ========== عرض واجهة النسخ الاحتياطي ==========
    renderBackupUI: function() {
        var storageInfo = this.checkStorageSpace();
        
        return `
            <div class="backup-section" style="margin-top: 2rem; padding: 1.5rem; background: var(--ctrl-card); border-radius: 16px; border: 1px solid var(--ctrl-border);">
                <h3 style="margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem;">
                    <span>💾</span> النسخ الاحتياطي والاستعادة
                </h3>
                
                <div class="storage-info" style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 12px; margin-bottom: 1rem;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>💽 مساحة التخزين المستخدمة:</span>
                        <span style="font-weight: 700; color: ${storageInfo.percentUsed > 80 ? '#ef4444' : '#10b981'}">${storageInfo.usedKB} KB</span>
                    </div>
                    <div style="width: 100%; height: 6px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden;">
                        <div style="width: ${Math.min(storageInfo.percentUsed, 100)}%; height: 100%; background: ${storageInfo.percentUsed > 80 ? '#ef4444' : '#6366f1'}; border-radius: 3px;"></div>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                    <button class="btn-primary" onclick="Backup.exportBackup()" style="display: flex; align-items: center; gap: 0.5rem; justify-content: center;">
                        📥 تصدير نسخة احتياطية
                    </button>
                    
                    <label class="btn-secondary" style="display: flex; align-items: center; gap: 0.5rem; justify-content: center; cursor: pointer; text-align: center;">
                        📤 استعادة من ملف
                        <input type="file" id="backup-file" accept=".json" style="display: none;" onchange="Backup.importBackup(this.files[0])">
                    </label>
                    
                    <button class="btn-danger" onclick="Backup.resetAll()" style="display: flex; align-items: center; gap: 0.5rem; justify-content: center;">
                        🗑️ حذف جميع البيانات
                    </button>
                </div>
                
                <div style="margin-top: 1rem; font-size: 0.75rem; color: var(--ctrl-text-muted); text-align: center;">
                    النسخ الاحتياطي التلقائي يتم كل 24 ساعة
                </div>
            </div>
        `;
    },
    
    showToast: function(msg) {
        var toast = document.getElementById('control-toast');
        if (toast) {
            toast.textContent = msg;
            toast.classList.add('show');
            setTimeout(function() { toast.classList.remove('show'); }, 3000);
        } else {
            console.log(msg);
        }
    }
};

window.Backup = Backup;

// بدء الجدولة التلقائية عند التحميل
setTimeout(function() {
    if (typeof Backup !== 'undefined') {
        Backup.scheduleAutoBackup();
    }
}, 5000);