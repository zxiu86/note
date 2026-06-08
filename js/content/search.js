/**
 * Search Module v2.0 - Secure & Smart
 * مع حماية من الهجمات وتأخير ذكي وحظر تلقائي
 */

const SearchModule = {
    searchInput: null,
    resultsContainer: null,
    categoriesGrid: null,
    searchDebounceTimer: null,
    searchAttempts: [], // لتتبع محاولات البحث
    blockUntil: 0, // وقت الحظر
    
    // الحدود الأمنية
    MAX_ATTEMPTS_PER_SECOND: 10,
    BLOCK_DURATION: 30000, // 30 ثانية حظر
    SEARCH_DELAY: 800, // 0.8 ثانية تأخير (أقل من 1 ثانية للسلاسة)
    
    init: function() {
        this.searchInput = document.getElementById('search-input');
        this.resultsContainer = document.getElementById('search-results');
        this.categoriesGrid = document.getElementById('categories-grid');
        
        if (this.searchInput) {
            // حدث البحث مع debounce
            this.searchInput.addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });
            
            // زر مسح البحث
            const clearBtn = document.getElementById('clear-search');
            if (clearBtn) {
                clearBtn.addEventListener('click', () => {
                    this.searchInput.value = '';
                    this.handleSearch('');
                    clearBtn.style.display = 'none';
                });
            }
            
            // إظهار/إخفاء زر المسح
            this.searchInput.addEventListener('keyup', () => {
                const clearBtn = document.getElementById('clear-search');
                if (clearBtn) {
                    clearBtn.style.display = this.searchInput.value ? 'flex' : 'none';
                }
            });
        }
        
        this.renderCategories();
    },
    
    // فحص الحظر
    isBlocked: function() {
        if (Date.now() < this.blockUntil) {
            const remaining = Math.ceil((this.blockUntil - Date.now()) / 1000);
            UI?.showToast(`⛔ تم حظرك مؤقتاً لمدة ${remaining} ثانية بسبب كثرة المحاولات`);
            return true;
        }
        return false;
    },
    
    // تسجيل محاولة بحث
    trackAttempt: function() {
        const now = Date.now();
        // إزالة المحاولات القديمة (أقدم من ثانية)
        this.searchAttempts = this.searchAttempts.filter(t => now - t < 1000);
        
        this.searchAttempts.push(now);
        
        if (this.searchAttempts.length > this.MAX_ATTEMPTS_PER_SECOND) {
            this.blockUntil = now + this.BLOCK_DURATION;
            this.searchAttempts = [];
            return false;
        }
        return true;
    },
    
    // تنقية النص من الأحقان (XSS Protection)
    sanitize: function(text) {
        if (!text) return '';
        return text
            .replace(/[<>]/g, '')  // منع HTML tags
            .replace(/['"\\;*()]/g, '') // منع أحقان SQLish
            .trim()
            .substring(0, 100); // حد أقصى 100 حرف
    },
    
    handleSearch: function(query) {
        // إلغاء البحث السابق
        if (this.searchDebounceTimer) {
            clearTimeout(this.searchDebounceTimer);
        }
        
        // تنظيف النص
        const cleanQuery = this.sanitize(query);
        
        // إذا كان الحقل فارغاً، أخفي النتائج وأظهر التصنيفات
        if (!cleanQuery) {
            this.showCategoriesView();
            return;
        }
        
        // فحص الحظر
        if (this.isBlocked()) return;
        
        // تأخير البحث (debounce)
        this.searchDebounceTimer = setTimeout(() => {
            this.performSearch(cleanQuery);
        }, this.SEARCH_DELAY);
    },
    
    performSearch: function(query) {
        // تسجيل المحاولة
        if (!this.trackAttempt()) {
            this.showBlockedMessage();
            return;
        }
        
        // إظهار حالة التحميل
        this.showLoading();
        
        // محاكاة بحث سريع (بدون تأخير إضافي لأننا نستخدم setTimeout بالفعل)
        setTimeout(() => {
            const results = this.searchInData(query);
            this.displayResults(results, query);
        }, 50);
    },
    
    searchInData: function(query) {
        // جمع كل المحتوى
        let allItems = [];
        
        if (CINE_DB.movies2026) allItems.push(...CINE_DB.movies2026);
        if (CINE_DB.series2026) allItems.push(...CINE_DB.series2026);
        if (CINE_DB.anime) allItems.push(...CINE_DB.anime);
        if (CINE_DB.latestAdditions) allItems.push(...CINE_DB.latestAdditions);
        
        // إزالة التكرارات
        const unique = [];
        const seen = new Set();
        for (const item of allItems) {
            if (!seen.has(item.id)) {
                seen.add(item.id);
                unique.push(item);
            }
        }
        
        // البحث الذكي (بالاسم، التصنيف، السنة)
        const lowerQuery = query.toLowerCase();
        
        return unique.filter(item => {
            return (
                (item.titleAr && item.titleAr.toLowerCase().includes(lowerQuery)) ||
                (item.category && item.category.toLowerCase().includes(lowerQuery)) ||
                (item.year && item.year.toString().includes(lowerQuery))
            );
        });
    },
    
    filterByCategory: function(category) {
        if (this.isBlocked()) return;
        
        this.showLoading();
        
        setTimeout(() => {
            let allItems = [];
            if (CINE_DB.movies2026) allItems.push(...CINE_DB.movies2026);
            if (CINE_DB.series2026) allItems.push(...CINE_DB.series2026);
            if (CINE_DB.anime) allItems.push(...CINE_DB.anime);
            
            const results = allItems.filter(item => item.category === category);
            this.displayResults(results, `التصنيف: ${category}`);
            
            // تحديث حقل البحث
            if (this.searchInput) {
                this.searchInput.value = `تصنيف: ${category}`;
                const clearBtn = document.getElementById('clear-search');
                if (clearBtn) clearBtn.style.display = 'flex';
            }
        }, 100);
    },
    
    renderCategories: function() {
    if (!this.categoriesGrid) return;
    
    const categories = CINE_DB.categories || [];
    
    let html = '';
    categories.forEach((cat) => {
        html += `
            <div class="category-card" onclick="SearchModule.filterByCategory('${cat.nameAr}')">
                <div class="category-icon" style="font-size: 2rem;">${this.getCategoryIcon(cat.id)}</div>
                <span style="font-weight: 600;">${cat.nameAr}</span>
                <span style="font-size: 0.7rem; color: rgba(255,255,255,0.5);">${this.getCategoryCount(cat.nameAr)} فيلماً</span>
            </div>
        `;
    });
    
    this.categoriesGrid.innerHTML = html;
},
    
    getCategoryIcon: function(catId) {
        const icons = {
            action: '⚡', adventure: '🗺️', comedy: '😂', crime: '🔪',
            drama: '🎭', family: '👨‍👩‍👧', fantasy: '🐉', history: '📜',
            horror: '🔪', mystery: '🕵️', romance: '💕', scifi: '👾',
            thriller: '🔫', war: '⚔️'
        };
        return icons[catId] || '🎬';
    },
    
    getCategoryCount: function(category) {
        let count = 0;
        if (CINE_DB.movies2026) count += CINE_DB.movies2026.filter(m => m.category === category).length;
        if (CINE_DB.series2026) count += CINE_DB.series2026.filter(s => s.category === category).length;
        if (CINE_DB.anime) count += CINE_DB.anime.filter(a => a.category === category).length;
        return count || 0;
    },
    
    showLoading: function() {
        if (this.resultsContainer) {
            this.resultsContainer.style.display = 'grid';
            this.resultsContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <div class="spinner" style="margin: 0 auto;"></div>
                    <p style="margin-top: 1rem; color: #64748b;">جاري البحث...</p>
                </div>
            `;
        }
        const categoriesView = document.getElementById('categories-view');
        if (categoriesView) categoriesView.style.display = 'none';
    },
    
    showCategoriesView: function() {
        const categoriesView = document.getElementById('categories-view');
        if (categoriesView) categoriesView.style.display = 'block';
        if (this.resultsContainer) {
            this.resultsContainer.style.display = 'none';
            this.resultsContainer.innerHTML = '';
        }
    },
    
    showBlockedMessage: function() {
        if (this.resultsContainer) {
            this.resultsContainer.style.display = 'grid';
            this.resultsContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <div style="font-size: 3rem;">🚫</div>
                    <h3 style="margin: 1rem 0; color: #ef4444;">تم حظرك مؤقتاً</h3>
                    <p style="color: #64748b;">لقد تجاوزت الحد المسموح من محاولات البحث</p>
                    <p style="color: #64748b;">يرجى الانتظار 30 ثانية ثم المحاولة مرة أخرى</p>
                </div>
            `;
        }
    },
    
    displayResults: function(items, queryText) {
        if (!this.resultsContainer) return;
        
        this.resultsContainer.style.display = 'grid';
        
        if (items.length === 0) {
            this.resultsContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <div style="font-size: 3rem;">🔍</div>
                    <h3 style="margin: 1rem 0;">لا توجد نتائج</h3>
                    <p style="color: #64748b;">لم نجد أي فيلم أو مسلسل مطابق لـ "${queryText}"</p>
                </div>
            `;
            return;
        }
        
        // عرض النتائج بشكل شبكي جميل
        let html = `
            <div style="grid-column: 1/-1; margin-bottom: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                    <h3 style="font-size: 1.2rem; font-weight: 600;">نتائج البحث (${items.length})</h3>
                    <button onclick="SearchModule.showCategoriesView()" style="background: transparent; border: none; color: #6366f1; cursor: pointer; display: flex; align-items: center; gap: 0.3rem;">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 18px;">
                            <polyline points="15 18 9 12 15 6"/>
                        </svg>
                        رجوع للتصنيفات
                    </button>
                </div>
            </div>
        `;
        
        items.forEach(item => {
            const inList = Storage.isInMyList ? Storage.isInMyList(item.id) : false;
            const safeTitle = (item.titleAr || '').replace(/'/g, "\\'");
            const posterUrl = item.poster || 'https://placehold.co/200x300/1a1d2e/6366f1?text=No+Image';
            
            html += `
                <div class="movie-card cinematic-card search-result-card" data-id="${item.id}" onclick="App.navigateTo('movie.html?id=${item.id}')" style="position: relative;">
                    <div class="card-image-wrapper">
                        <img src="${posterUrl}" alt="${item.titleAr}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='https://placehold.co/200x300/1a1d2e/6366f1?text=${encodeURIComponent(item.titleAr.substring(0, 10))}'">
                    </div>
                    <div class="card-overlay">
                        <div class="card-rating">⭐ ${item.rating || '8.0'}</div>
                        <h3>${item.titleAr}</h3>
                        <p>${item.year} • ${item.category}</p>
                        ${item.duration ? `<p style="font-size: 0.7rem; color: #f59e0b;">🎬 ${item.duration}</p>` : ''}
                        ${item.episodes ? `<p style="font-size: 0.7rem; color: #10b981;">📺 ${item.episodes}</p>` : ''}
                    </div>
                    <button class="add-to-list-btn" onclick="event.stopPropagation(); SearchModule.toggleFromSearch(${item.id}, '${safeTitle}', '${posterUrl}', '${item.year}', '${item.category}')">
                        <svg viewBox="0 0 24 24" fill="${inList ? '#ef4444' : 'none'}" stroke="white" stroke-width="2">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                    </button>
                </div>
            `;
        });
        
        this.resultsContainer.innerHTML = html;
        
        // إخفاء التصنيفات
        const categoriesView = document.getElementById('categories-view');
        if (categoriesView) categoriesView.style.display = 'none';
    },
    
    toggleFromSearch: function(id, title, poster, year, category) {
        if (typeof Storage !== 'undefined') {
            if (Storage.isInMyList && Storage.isInMyList(id)) {
                Storage.removeFromMyList(id);
                UI?.showToast('تم الإزالة ❌');
            } else {
                Storage.addToMyList({ id, titleAr: title, poster, year, category });
                UI?.showToast('تمت الإضافة ✅');
            }
            
            // تحديث الزر في نتائج البحث
            const btnSvg = document.querySelector(`.search-result-card[data-id="${id}"] .add-to-list-btn svg`);
            if (btnSvg) {
                btnSvg.setAttribute('fill', (Storage.isInMyList && Storage.isInMyList(id)) ? '#ef4444' : 'none');
            }
            
            if (typeof App !== 'undefined' && App.loadMyList) App.loadMyList();
        }
    }
};

// تشغيل البحث عند تحميل الصفحة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => SearchModule.init());
} else {
    SearchModule.init();
}