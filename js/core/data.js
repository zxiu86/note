// data.js - CINE LINK Unified Data Source
// هذا الملف الآن يقرأ البيانات من localStorage بشكل حصري

// الكائن الرئيسي - سيتم تحديثه ديناميكياً من localStorage
const CINE_DB = {
    categories: [
        { id: 'action', nameAr: 'أكشن' },
        { id: 'adventure', nameAr: 'مغامرة' },
        { id: 'comedy', nameAr: 'كوميدي' },
        { id: 'crime', nameAr: 'جريمة' },
        { id: 'drama', nameAr: 'دراما' },
        { id: 'family', nameAr: 'عائلي' },
        { id: 'fantasy', nameAr: 'خيال' },
        { id: 'history', nameAr: 'تاريخي' },
        { id: 'horror', nameAr: 'رعب' },
        { id: 'mystery', nameAr: 'غموض' },
        { id: 'romance', nameAr: 'رومانسي' },
        { id: 'scifi', nameAr: 'خيال علمي' },
        { id: 'thriller', nameAr: 'تشويق وإثارة' },
        { id: 'war', nameAr: 'حرب' }
    ],

    // الصور الرمزية
    avatars: [
        'picture/avatar1.webp',
        'picture/avatar2.webp',
        'picture/avatar3.webp',
        'picture/avatar4.webp',
        'picture/avatar5.webp'
    ],

    // هذه الخصائص سيتم تعبئتها ديناميكياً من localStorage
    movies2026: [],
    series2026: [],
    anime: [],
    latestAdditions: [],
    slider: [],

    // دالة لتحديث البيانات من localStorage (تستدعيها ContentManager بعد أي تغيير)
    _refresh: function() {
        if (typeof ContentManager !== 'undefined') {
            this.movies2026 = ContentManager.getMovies();
            this.series2026 = ContentManager.getSeries();
            this.anime = ContentManager.getAnime();
            
            // تجميع آخر الإضافات (أحدث 10 عناصر من جميع الأنواع)
            const all = [...this.movies2026, ...this.series2026, ...this.anime];
            all.sort((a, b) => (b.id || 0) - (a.id || 0));
            this.latestAdditions = all.slice(0, 12);
            
            // السلايدر: أول 5 عناصر من أحدث الإضافات
            this.slider = this.latestAdditions.slice(0, 5).map(item => ({
                id: item.id,
                titleAr: item.titleAr,
                year: item.year,
                category: item.category,
                rating: item.rating || '8.0',
                poster: item.poster,
                backdrop: item.backdrop || item.poster,
                type: item.duration ? 'movie' : (item.episodes ? 'series' : 'anime'),
                description: item.description || `فيلم ${item.titleAr}`
            }));
        }
    }
};

// تعريض الكائن لبقية الملفات
window.CINE_DB = CINE_DB;

// ملاحظة: التهيئة الأولية للبيانات ستتم عبر ContentManager.initDefaultData()
// التي تستدعيها remaining scripts بعد تحميل data.js