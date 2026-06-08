/**
 * CINE LINK - Movie Details Page
 * movie.js — النسخة المحدّثة
 *
 * التحديثات:
 * - أزرار المشاهدة الآن تنقل لصفحة wtcher.html بدل المودال
 * - إضافة Page Transition عند التنقل
 * - تحسين معالجة الأخطاء والصور
 */

const MovieApp = {
    currentMovie : null,
    movieId      : null,

    // ─── Init ────────────────────────────────────────────
    init: function() {
        // Fade in عند تحميل الصفحة
        requestAnimationFrame(() => {
            setTimeout(() => {
                var veil = document.getElementById('page-veil');
                if (veil) veil.classList.replace('visible', 'invisible');
            }, 30);
        });

        this.movieId = this.getMovieIdFromUrl();
        if (!this.movieId) {
            this.navigateTo('cine.html');
            return;
        }

        this.loadMovieData();
        this.setupEventListeners();
        this.checkSavedRating();
    },

    getMovieIdFromUrl: function() {
        var params = new URLSearchParams(window.location.search);
        return params.get('id');
    },

    // ─── Load Data ───────────────────────────────────────
    loadMovieData: function() {
        var allContent = [
            ...ContentManager.getMovies().map(m => ({ ...m, contentType: 'movie' })),
            ...ContentManager.getSeries().map(s => ({ ...s, contentType: 'series' })),
            ...ContentManager.getAnime().map(a  => ({ ...a, contentType: 'anime' }))
        ];

        var movie = allContent.find(item => item.id == this.movieId);

        if (!movie) {
            this.showError('المحتوى غير موجود أو تم حذفه');
            return;
        }

        this.currentMovie = movie;
        this.renderMovieDetails(movie);
    },

    // ─── Render ──────────────────────────────────────────
    renderMovieDetails: function(movie) {
        var el = {
            title    : document.getElementById('movie-title'),
            year     : document.getElementById('movie-year'),
            category : document.getElementById('movie-category'),
            duration : document.getElementById('movie-duration'),
            desc     : document.getElementById('movie-description'),
            poster   : document.getElementById('movie-poster'),
            backdrop : document.getElementById('movie-backdrop')
        };

        if (el.title)    el.title.textContent    = movie.titleAr  || 'غير معروف';
        if (el.year)     el.year.textContent      = movie.year     || '-';
        if (el.category) el.category.textContent  = movie.category || '-';
        if (el.duration) el.duration.textContent  = movie.duration || movie.episodes || 'غير محدد';
        if (el.desc)     el.desc.textContent      = movie.description || 'لا يوجد وصف متوفر لهذا المحتوى';

        if (el.poster) {
            el.poster.src = movie.poster || '';
            el.poster.onerror = function() {
                this.src = 'https://via.placeholder.com/300x450/1a1d2e/6366f1?text=CINE+LINK';
            };
        }

        if (el.backdrop) {
            el.backdrop.style.backgroundImage = `url(${movie.backdrop || movie.poster || ''})`;
        }

        document.title = (movie.titleAr || 'فيلم') + ' | CINE LINK';

        // ===== أزرار المشاهدة — ضبط حالة الروابط =====
        var btn1 = document.querySelector('.watch-btn.primary');
        var btn2 = document.querySelector('.watch-btn.secondary');

        if (btn1) {
            var hasLink1 = movie.watchLink1 && movie.watchLink1.trim();
            btn1.style.opacity = hasLink1 ? '1' : '0.5';
            btn1.title = hasLink1 ? '' : 'الرابط غير متوفر حالياً';
        }
        if (btn2) {
            var hasLink2 = movie.watchLink2 && movie.watchLink2.trim();
            btn2.style.opacity = hasLink2 ? '1' : '0.5';
            btn2.title = hasLink2 ? '' : 'الرابط غير متوفر حالياً';
        }

        this.loadSimilarContent(movie);
    },

    loadSimilarContent: function(current) {
    var container = document.getElementById('similar-movies');
    var countSpan = document.getElementById('similar-count');
    if (!container) return;
    
    // استخدام نظام الاقتراحات الذكية إذا كان موجوداً
    if (typeof Suggestions !== 'undefined') {
        Suggestions.renderSimilar('similar-movies', current);
        
        // تحديث العدد
        var similarCount = document.querySelectorAll('#similar-movies .similar-card').length;
        if (countSpan) countSpan.textContent = similarCount + ' عنصر';
        return;
    }
    
    // ===== Fallback: الطريقة القديمة (إذا لم يكن Suggestions موجوداً) =====
    var all = [
        ...ContentManager.getMovies(),
        ...ContentManager.getSeries(),
        ...ContentManager.getAnime()
    ];
    
    var similar = all.filter(function(item) {
        return item.id != current.id && 
               (item.category === current.category || 
                Math.abs((item.year || 0) - (current.year || 0)) <= 2);
    }).slice(0, 6);
    
    if (countSpan) countSpan.textContent = similar.length + ' عنصر';
    
    if (similar.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">لا يوجد محتوى مشابه</p>';
        return;
    }
    
    container.innerHTML = similar.map(function(item) {
        return `
            <div class="similar-card" onclick="MovieApp.navigateTo('movie.html?id=${item.id}')">
                <img src="${item.poster}" alt="${item.titleAr}" loading="lazy"
                     onerror="this.src='https://via.placeholder.com/200x300/1a1d2e/6366f1?text=CINE'">
                <div class="similar-card-info">
                    <h3>${item.titleAr}</h3>
                    <p>${item.year} • ${item.category}</p>
                </div>
            </div>
        `;
    }).join('');
},

    // ─── Play Movie → Navigate to wtcher.html ──────────
    playMovie: function(serverNum) {
        if (!this.currentMovie) return;

        var link = serverNum === 1
            ? this.currentMovie.watchLink1
            : this.currentMovie.watchLink2;

        if (!link || !link.trim()) {
            this.showToast('⛔ الرابط غير متوفر حالياً — جرّب السيرفر الآخر');
            return;
        }

        // ✅ الانتقال لصفحة المشاهدة
        this.navigateTo('wtcher.html?id=' + this.movieId + '&server=' + serverNum);
    },

    // ─── Navigation with Transition ─────────────────────
    navigateTo: function(url) {
        var veil = document.getElementById('page-veil');
        if (veil) {
            veil.classList.replace('invisible', 'visible');
            setTimeout(function() { window.location.href = url; }, 380);
        } else {
            // Fallback: body fade
            document.body.style.transition = 'opacity 0.35s ease';
            document.body.style.opacity    = '0';
            setTimeout(function() { window.location.href = url; }, 360);
        }
    },

    // ─── Rating ─────────────────────────────────────────
    setupEventListeners: function() {
        var stars = document.querySelectorAll('#user-rating span');
        stars.forEach(star => {
            star.addEventListener('click', (e) => {
                var val = e.target.getAttribute('data-value');
                this.setRating(val);
            });
            star.addEventListener('mouseenter', (e) => {
                var val = parseInt(e.target.getAttribute('data-value'));
                stars.forEach((s, i) => s.style.color = i < val ? '#fbbf24' : '#4b5563');
            });
        });

        document.querySelector('#user-rating')?.addEventListener('mouseleave', () => {
            var saved = localStorage.getItem('rating_' + this.movieId);
            this.highlightStars(saved || 0);
        });
    },

    setRating: function(value) {
        localStorage.setItem('rating_' + this.movieId, value);
        this.highlightStars(value);
        var txt = document.getElementById('rating-text');
        if (txt) txt.textContent = 'تقييمك: ' + value + ' ⭐';
        this.showToast('تم حفظ تقييمك! ⭐');
    },

    checkSavedRating: function() {
        var saved = localStorage.getItem('rating_' + this.movieId);
        if (saved) {
            this.highlightStars(saved);
            var txt = document.getElementById('rating-text');
            if (txt) txt.textContent = 'تقييمك: ' + saved + ' ⭐';
        }
    },

    highlightStars: function(count) {
        document.querySelectorAll('#user-rating span').forEach((star, idx) => {
            star.style.color = idx < count ? '#fbbf24' : '#4b5563';
        });
    },

    // ─── Toast ───────────────────────────────────────────
    showToast: function(msg) {
        var toast    = document.getElementById('toast');
        var toastMsg = document.getElementById('toast-message');
        if (toast && toastMsg) {
            toastMsg.textContent = msg;
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 3000);
        }
    },

    // ─── Error ───────────────────────────────────────────
    showError: function(msg) {
        var titleEl = document.getElementById('movie-title');
        var descEl  = document.getElementById('movie-description');
        if (titleEl) titleEl.textContent = '⚠️ خطأ';
        if (descEl)  descEl.textContent  = msg;
        this.showToast('⚠️ ' + msg);
        setTimeout(() => this.navigateTo('cine.html'), 3000);
    },

    // ─── Poster Input (used by control panel) ────────────
    togglePosterInputMode: function(mode) {
        var btnUrl  = document.getElementById('btn-url-mode');
        var btnFile = document.getElementById('btn-file-mode');

        if (btnUrl && btnFile) {
            if (mode === 'url') {
                btnUrl.style.background  = 'var(--ctrl-accent)';
                btnUrl.style.color       = 'white';
                btnFile.style.background = 'transparent';
                btnFile.style.color      = 'var(--ctrl-text)';
            } else {
                btnFile.style.background = 'var(--ctrl-accent)';
                btnFile.style.color      = 'white';
                btnUrl.style.background  = 'transparent';
                btnUrl.style.color       = 'var(--ctrl-text)';
            }
        }

        var urlContainer  = document.getElementById('poster-url-container');
        var fileContainer = document.getElementById('poster-file-container');
        var urlInput      = document.getElementById('content-poster');
        var fileInput     = document.getElementById('content-poster-file');

        if (mode === 'url') {
            if (urlContainer)  urlContainer.style.display  = 'block';
            if (fileContainer) fileContainer.style.display = 'none';
            if (urlInput)      urlInput.disabled  = false;
            if (fileInput)     fileInput.disabled = true;
        } else {
            if (urlContainer)  urlContainer.style.display  = 'none';
            if (fileContainer) fileContainer.style.display = 'block';
            if (urlInput)      urlInput.disabled  = true;
            if (fileInput)     fileInput.disabled = false;
        }
    },

    handlePosterFileSelect: function(event) {
        var file = event.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            this.showToast('الرجاء اختيار ملف صورة فقط!');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            this.showToast('حجم الصورة كبير جداً (الحد الأقصى 5MB)');
            return;
        }

        var reader = new FileReader();
        reader.onload = (e) => {
            var urlInput = document.getElementById('content-poster');
            if (urlInput) urlInput.value = e.target.result;

            var preview = document.getElementById('poster-preview');
            if (preview) {
                preview.src            = e.target.result;
                preview.style.display  = 'block';
            }

            this.showToast('✅ تم تحميل الصورة بنجاح');
        };
        reader.readAsDataURL(file);
    }
};

// ─── Global Helpers ──────────────────────────────────────
function playMovie(serverNum) { MovieApp.playMovie(serverNum); }
function closeVideo()         { /* legacy — no longer used */ }

// ─── Boot ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => MovieApp.init());
