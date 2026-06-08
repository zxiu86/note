// suggestions.js - نظام الاقتراحات الذكية (متوافق مع movie.js)

const Suggestions = {
    // جلب محتوى مشابه باستخدام التصنيف والسنة
    getSimilar: function(currentItem, limit) {
        limit = limit || 6;
        if (!currentItem) return [];

        // تحديد نوع المحتوى
        var contentType = currentItem.contentType || 
                         (currentItem.duration ? 'movie' : (currentItem.episodes ? 'series' : 'anime'));
        
        // جلب كل المحتوى من نفس النوع
        var allContent = [];
        if (contentType === 'movie') allContent = ContentManager.getMovies();
        else if (contentType === 'series') allContent = ContentManager.getSeries();
        else allContent = ContentManager.getAnime();

        // حساب درجة التشابه
        var scored = [];
        for (var i = 0; i < allContent.length; i++) {
            var item = allContent[i];
            if (item.id == currentItem.id) continue;
            
            var score = 0;
            
            // نفس التصنيف +50 نقطة
            if (item.category === currentItem.category) score += 50;
            
            // نفس السنة أو بفارق سنة +20 نقطة
            var yearDiff = Math.abs((item.year || 0) - (currentItem.year || 0));
            if (yearDiff <= 1) score += 20;
            else if (yearDiff <= 3) score += 10;
            
            // عدد المشاهدات من Stats (شعبية) +1 لكل 5 مشاهدات (حد أقصى 30)
            if (typeof Stats !== 'undefined') {
                var views = Stats.getViewCount(item.id);
                score += Math.min(views / 5, 30);
            }
            
            scored.push({ item: item, score: score });
        }
        
        // ترتيب تنازلي حسب الدرجة
        scored.sort(function(a, b) { return b.score - a.score; });
        
        return scored.slice(0, limit).map(function(s) { return s.item; });
    },

    // عرض الاقتراحات في صفحة الفيلم
    renderSimilar: function(containerId, currentItem) {
        var container = document.getElementById(containerId);
        if (!container) return;
        
        var similar = this.getSimilar(currentItem, 6);
        
        if (similar.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">لا يوجد محتوى مشابه</p>';
            return;
        }
        
        var html = '';
        for (var i = 0; i < similar.length; i++) {
            var item = similar[i];
            html += `
                <div class="similar-card" onclick="MovieApp.navigateTo('movie.html?id=${item.id}')">
                    <img src="${item.poster}" alt="${item.titleAr}" loading="lazy"
                         onerror="this.src='https://via.placeholder.com/200x300/1a1d2e/6366f1?text=CINE'">
                    <div class="similar-card-info">
                        <h3>${item.titleAr}</h3>
                        <p>${item.year} • ${item.category}</p>
                    </div>
                </div>
            `;
        }
        
        container.innerHTML = html;
    }
};

window.Suggestions = Suggestions;