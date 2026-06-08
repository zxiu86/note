/**
 * Infinite Horizontal Scroll - نسخة نظيفة
 * يجمع البيانات من movies2026, series2026, anime تلقائياً
 */

const InfiniteScroll = {
    container: null,
    wrapper: null,
    items: [],
    cardWidth: 220,
    currentX: 0,
    animationId: null,
    speed: 0.8,
    isPaused: false,
    dragActive: false,
    dragStartX: 0,
    dragStartTransform: 0,
    totalWidth: 0,

    init: function() {
        this.container = document.getElementById('infinite-scroll-track');
// تجنب الخطأ في control.html
    if (!document.getElementById('infinite-scroll-track')) {
        console.log('Infinite scroll not needed in this page');
          return;
     }
        this.wrapper = this.container.parentElement;
        this.loadData();
        this.setupEvents();
        this.startAnimation();
    },

    loadData: function() {
        // جمع البيانات من جميع المصادر
        let allItems = [];
        
        if (typeof CINE_DB !== 'undefined') {
            if (CINE_DB.movies2026 && CINE_DB.movies2026.length > 0) {
                allItems.push(...CINE_DB.movies2026);
            }
            if (CINE_DB.series2026 && CINE_DB.series2026.length > 0) {
                allItems.push(...CINE_DB.series2026);
            }
            if (CINE_DB.anime && CINE_DB.anime.length > 0) {
                allItems.push(...CINE_DB.anime);
            }
            if (CINE_DB.latestAdditions && CINE_DB.latestAdditions.length > 0) {
                allItems.push(...CINE_DB.latestAdditions);
            }
        }
        
        // إزالة التكرارات بناءً على id
        const uniqueItems = [];
        const seenIds = new Set();
        for (const item of allItems) {
            if (!seenIds.has(item.id)) {
                seenIds.add(item.id);
                uniqueItems.push(item);
            }
        }
        
        this.items = uniqueItems;
        
        if (this.items.length === 0) {
            this.container.innerHTML = '<div style="padding: 2rem; text-align: center; color: #94a3b8;">📭 لا توجد بيانات حالياً<br><span style="font-size: 0.8rem;">أضف أفلاماً أو مسلسلات في data.js</span></div>';
            return;
        }
        
        this.buildSlider();
    },

    buildSlider: function() {
        // تكرار العناصر 3 مرات للحصول على تأثير لا نهائي
        let repeated = [];
        for (let i = 0; i < 3; i++) {
            repeated.push(...this.items);
        }
        
        this.totalWidth = repeated.length * this.cardWidth;
        this.container.style.width = this.totalWidth + 'px';
        this.container.innerHTML = repeated.map(item => this.createCardHTML(item)).join('');
        
        this.attachCardEvents();
        
        console.log(`✅ تم بناء السلايدر اللانهائي: ${this.items.length} عنصر فريد، ${repeated.length} بطاقة مع التكرار`);
    },

    createCardHTML: function(item) {
        const inList = (typeof Storage !== 'undefined' && Storage.isInMyList && Storage.isInMyList(item.id)) ? true : false;
        const safeTitle = (item.titleAr || '').replace(/'/g, "\\'");
        
        // صور مضمونة من Unsplash (صور أفلام حقيقية)
        const guaranteedImages = [
            "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=200&h=300&fit=crop",
            "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=200&h=300&fit=crop",
            "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=200&h=300&fit=crop",
            "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=200&h=300&fit=crop",
            "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=200&h=300&fit=crop",
            "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=200&h=300&fit=crop",
            "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=200&h=300&fit=crop"
        ];
        
        // استخدم رابط الصورة الأصلي إذا وجد، وإلا استخدم الصورة المضمونة
        let posterUrl = item.poster;
        if (!posterUrl || posterUrl === '' || posterUrl.includes('undefined')) {
            posterUrl = guaranteedImages[Math.abs(item.id) % guaranteedImages.length];
        }
        
        // تحديد النوع والمدة/الحلقات
        let durationText = '';
        if (item.duration) {
            durationText = `<div style="margin-top: 0.3rem;"><span style="font-size: 0.7rem; color: #f59e0b;">🎬 ${item.duration}</span></div>`;
        } else if (item.episodes) {
            durationText = `<div style="margin-top: 0.3rem;"><span style="font-size: 0.7rem; color: #10b981;">📺 ${item.episodes}</span></div>`;
        }
        
        return `
            <div class="movie-card infinite-card" data-id="${item.id}" style="width: 200px; margin: 0 10px; display: inline-block; vertical-align: top; cursor: pointer; background: #1a1d2e; border-radius: 12px; overflow: hidden; position: relative;">
                <div class="card-image-wrapper" style="aspect-ratio: 2/3; background: #2a2e45; overflow: hidden;">
                    <img src="${posterUrl}" 
                         alt="${item.titleAr}" 
                         style="width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.3s ease;"
                         onerror="this.onerror=null; this.src='https://placehold.co/200x300/6366f1/white?text=${encodeURIComponent(item.titleAr.substring(0, 10))}'">
                </div>
                
                <!-- Overlay التفاصيل - يظهر عند hover -->
                <div class="card-overlay" style="position: absolute; bottom: 0; left: 0; right: 0; padding: 1rem; background: linear-gradient(to top, rgba(10,10,15,0.95) 0%, rgba(10,10,15,0.5) 60%, transparent 100%); opacity: 0; transition: opacity 0.3s ease; z-index: 5;">
                    <div class="card-rating" style="color: #f59e0b; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.25rem;">⭐ ${item.rating || '8.0'}</div>
                    <h3 style="font-size: 1rem; font-weight: 700; margin: 0.25rem 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.titleAr}</h3>
                    <p style="font-size: 0.75rem; color: #94a3b8; margin: 0.15rem 0;">${item.year || '2026'} • ${item.category || 'قادم'}</p>
                    ${durationText}
                </div>
                
                <!-- زر الإضافة إلى القائمة -->
                <button class="add-to-list-btn" onclick="event.stopPropagation(); InfiniteScroll.toggleItem(${item.id}, '${safeTitle}', '${posterUrl}', '${item.year || '2026'}', '${item.category || 'قادم'}')" style="position: absolute; top: 8px; right: 8px; width: 32px; height: 32px; border-radius: 50%; background: rgba(0,0,0,0.6); backdrop-filter: blur(4px); border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 10; transition: all 0.2s ease;">
                    <svg viewBox="0 0 24 24" fill="${inList ? '#ef4444' : 'none'}" stroke="white" stroke-width="2" style="width: 16px; height: 16px;">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                </button>
            </div>
        `;
    },

    attachCardEvents: function() {
        document.querySelectorAll('.infinite-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('.add-to-list-btn')) return;
                const id = card.getAttribute('data-id');
                if (id) window.location.href = `movie.html?id=${id}`;
            });
        });
    },

    startAnimation: function() {
        if (this.animationId) cancelAnimationFrame(this.animationId);
        
        const step = () => {
            if (!this.isPaused && !this.dragActive && this.items.length > 0) {
                this.currentX -= this.speed;
                const setWidth = this.items.length * this.cardWidth;
                if (Math.abs(this.currentX) >= setWidth) {
                    this.currentX += setWidth;
                }
                this.container.style.transform = `translateX(${this.currentX}px)`;
            }
            this.animationId = requestAnimationFrame(step);
        };
        
        this.animationId = requestAnimationFrame(step);
    },

    setupEvents: function() {
        if (!this.wrapper) return;
        
        this.wrapper.addEventListener('mouseenter', () => { this.isPaused = true; });
        this.wrapper.addEventListener('mouseleave', () => { this.isPaused = false; });

        this.wrapper.addEventListener('mousedown', (e) => {
            this.dragActive = true;
            this.dragStartX = e.clientX;
            this.dragStartTransform = this.currentX;
            this.wrapper.style.cursor = 'grabbing';
            e.preventDefault();
        });
        
        window.addEventListener('mousemove', (e) => {
            if (!this.dragActive) return;
            const dx = e.clientX - this.dragStartX;
            this.currentX = this.dragStartTransform + dx;
            const setWidth = this.items.length * this.cardWidth;
            if (this.currentX > 0) this.currentX = 0;
            if (this.currentX < -this.totalWidth + window.innerWidth) this.currentX = -this.totalWidth + window.innerWidth;
            this.container.style.transform = `translateX(${this.currentX}px)`;
        });
        
        window.addEventListener('mouseup', () => {
            this.dragActive = false;
            if (this.wrapper) this.wrapper.style.cursor = 'grab';
        });

        this.wrapper.addEventListener('touchstart', (e) => {
            this.dragActive = true;
            this.dragStartX = e.touches[0].clientX;
            this.dragStartTransform = this.currentX;
            e.preventDefault();
        });
        
        window.addEventListener('touchmove', (e) => {
            if (!this.dragActive) return;
            const dx = e.touches[0].clientX - this.dragStartX;
            this.currentX = this.dragStartTransform + dx;
            const setWidth = this.items.length * this.cardWidth;
            if (this.currentX > 0) this.currentX = 0;
            if (this.currentX < -this.totalWidth + window.innerWidth) this.currentX = -this.totalWidth + window.innerWidth;
            this.container.style.transform = `translateX(${this.currentX}px)`;
        });
        
        window.addEventListener('touchend', () => {
            this.dragActive = false;
        });

        this.wrapper.style.cursor = 'grab';
    },

    toggleItem: function(id, title, poster, year, category) {
        if (typeof Storage !== 'undefined') {
            if (Storage.isInMyList && Storage.isInMyList(id)) {
                Storage.removeFromMyList(id);
                if (UI && UI.showToast) UI.showToast('تم الإزالة ❌');
            } else {
                Storage.addToMyList({ id, titleAr: title, poster, year, category });
                if (UI && UI.showToast) UI.showToast('تمت الإضافة ✅');
            }
            
            // تحديث الزر
            const card = this.container ? this.container.querySelector(`.infinite-card[data-id="${id}"]`) : null;
            if (card) {
                const btnSvg = card.querySelector('.add-to-list-btn svg');
                if (btnSvg) {
                    btnSvg.setAttribute('fill', (Storage.isInMyList && Storage.isInMyList(id)) ? '#ef4444' : 'none');
                }
            }
            
            if (typeof App !== 'undefined' && App.loadMyList) App.loadMyList();
        }
    }
};

// بدء التشغيل
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => InfiniteScroll.init());
} else {
    setTimeout(() => InfiniteScroll.init(), 100);
}
