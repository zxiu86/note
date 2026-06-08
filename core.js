/**
 * CINE LINK - CORE ENGINE
 * Managed by: The Godfather
 */

const Core = {
    // الترتيب هنا مقدّس لضمان عدم حدوث أخطاء
    scripts: [
        "js/core/data.js",
        "js/supabase.js",
        "js/core/storage.js",
        "js/core/ui.js",
        "js/content/search.js",
        "js/user/account.js",
        "js/content/slider.js",
        "js/content/infinite-scroll.js",
        "js/user/messages.js",
        "js/stats/stats.js",
        "js/stats/suggestions.js",
        "js/user/notifications.js",
        "js/core/main.js"
    ],

    init: function() {
        console.log("🛠️ نظام Core بدأ بتجميع أجزاء CINE LINK...");
        this.loadScripts(0);
    },

    loadScripts: function(index) {
        if (index < this.scripts.length) {
            let script = document.createElement('script');
            script.src = this.scripts[index] + "?v=" + Date.now(); // منع مشاكل الكاش
            script.async = false; // إجبار المتصفح على الانتظار
            
            script.onload = () => {
                console.log(`✅ جاهز: ${this.scripts[index]}`);
                this.loadScripts(index + 1);
            };

            script.onerror = () => {
                console.error(`❌ كارثة! فشل تحميل: ${this.scripts[index]}`);
            };

            document.body.appendChild(script);
        } else {
            this.launchApp();
        }
    },

    launchApp: function() {
        console.log("🚀 المحرك جاهز.. انطلاق يا زيزو!");
        if (typeof App !== 'undefined') {
            App.init();
        }
    }
};

// تشغيل الكور فوراً
Core.init();
