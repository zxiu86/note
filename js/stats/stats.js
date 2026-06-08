// stats.js - نظام إحصائيات المشاهدة

const Stats = {
    // مفتاح التخزين
    KEY: 'cine_watch_stats',
    
    // تسجيل مشاهدة
    recordWatch: function(contentId, contentType, userId, watchLink) {
        if (!userId) {
            userId = Storage.getZID();
        }
        if (!userId) return;
        
        var stats = this.getAllStats();
        var now = new Date();
        
        // إضافة سجل جديد
        stats.push({
            id: Date.now() + Math.random(),
            contentId: contentId,
            contentType: contentType,
            userId: userId,
            watchLink: watchLink,
            timestamp: now.toISOString(),
            date: now.toLocaleDateString('en-CA') // YYYY-MM-DD
        });
        
        // الاحتفاظ فقط بآخر 1000 تسجيل (لتفادي امتلاء localStorage)
        if (stats.length > 1000) {
            stats = stats.slice(-1000);
        }
        
        localStorage.setItem(this.KEY, JSON.stringify(stats));
        console.log('📊 تم تسجيل مشاهدة:', contentId, 'بواسطة', userId);
    },
    
    // جلب جميع الإحصائيات
    getAllStats: function() {
        var data = localStorage.getItem(this.KEY);
        return data ? JSON.parse(data) : [];
    },
    
    // جلب إحصائيات مستخدم معين
    getUserStats: function(userId) {
        var stats = this.getAllStats();
        return stats.filter(function(s) { return s.userId === userId; });
    },
    
    // جلب إحصائيات محتوى معين
    getContentStats: function(contentId) {
        var stats = this.getAllStats();
        return stats.filter(function(s) { return s.contentId == contentId; });
    },
    
    // عدد مشاهدات محتوى معين
    getViewCount: function(contentId) {
        return this.getContentStats(contentId).length;
    },
    
    // أكثر 5 محتوى مشاهدة
    getTopContent: function(limit) {
        limit = limit || 5;
        var stats = this.getAllStats();
        var counts = {};
        
        for (var i = 0; i < stats.length; i++) {
            var id = stats[i].contentId;
            counts[id] = (counts[id] || 0) + 1;
        }
        
        var sorted = [];
        for (var id in counts) {
            sorted.push({ id: id, count: counts[id] });
        }
        sorted.sort(function(a, b) { return b.count - a.count; });
        
        return sorted.slice(0, limit);
    },
    
    // أكثر 5 مستخدمين نشاطاً
    getTopUsers: function(limit) {
        limit = limit || 5;
        var stats = this.getAllStats();
        var counts = {};
        
        for (var i = 0; i < stats.length; i++) {
            var userId = stats[i].userId;
            counts[userId] = (counts[userId] || 0) + 1;
        }
        
        var sorted = [];
        for (var userId in counts) {
            sorted.push({ userId: userId, count: counts[userId] });
        }
        sorted.sort(function(a, b) { return b.count - a.count; });
        
        return sorted.slice(0, limit);
    },
    
    // إجمالي ساعات المشاهدة (تقديري: كل مشاهدة = ساعتين في المتوسط)
    getTotalWatchHours: function() {
        var stats = this.getAllStats();
        return (stats.length * 2).toFixed(0);
    },
    
    // إحصائيات يومية (للرسم البياني)
    getDailyStats: function(days) {
        days = days || 7;
        var stats = this.getAllStats();
        var daily = {};
        
        // تهيئة الأيام
        for (var i = 0; i < days; i++) {
            var date = new Date();
            date.setDate(date.getDate() - i);
            var dateStr = date.toLocaleDateString('en-CA');
            daily[dateStr] = 0;
        }
        
        // تجميع المشاهدات
        for (var i = 0; i < stats.length; i++) {
            var dateStr = stats[i].date;
            if (daily[dateStr] !== undefined) {
                daily[dateStr]++;
            }
        }
        
        // تحويل إلى مصفوفة مرتبة
        var result = [];
        for (var date in daily) {
            result.push({ date: date, count: daily[date] });
        }
        result.sort(function(a, b) { return a.date.localeCompare(b.date); });
        
        return result;
    },
    
    // مسح الإحصائيات (للتجربة)
    clearAll: function() {
        localStorage.removeItem(this.KEY);
        console.log('🗑️ تم مسح جميع الإحصائيات');
    }
};

// تعريف Stats في النطاق العام
window.Stats = Stats;