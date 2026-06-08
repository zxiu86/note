var HeroSlider = {
    currentIndex: 0,
    items: [],
    container: null,
    dotsContainer: null,
    progressBar: null,
    autoPlayTimer: null,
    progressTimer: null,
    isPaused: false,
    slideDuration: 5000,

    init: function() {
        this.container = document.getElementById('slider-container');
        this.dotsContainer = document.getElementById('slider-dots');
        this.progressBar = document.getElementById('slider-progress-bar');
        
        if (!this.container) return;
        
        this.items = CINE_DB.slider;
        this.render();
        this.startAutoPlay();
        this.setupTouch();
        this.setupKeyboard();
    },

    render: function() {
        // Render slides
        var html = '';
        for (var i = 0; i < this.items.length; i++) {
            var item = this.items[i];
            html += '<div class="slider-item ' + (i === 0 ? 'active' : '') + '">' +
                '<img src="' + item.backdrop + '" alt="' + item.titleAr + '">' +
                '<div class="slider-content">' +
                    '<div class="slider-meta">' +
                        '<span class="slider-badge">' + item.year + '</span>' +
                        '<span class="slider-badge">' + item.category + '</span>' +
                        '<span class="slider-badge rating">⭐ ' + item.rating + '</span>' +
                    '</div>' +
                    '<h2 class="slider-title">' + item.titleAr + '</h2>' +
                    '<p class="slider-description">' + (item.description || '') + '</p>' +
                '</div>' +
            '</div>';
        }
        this.container.innerHTML = html;
        
        // Render dots
        var dotsHtml = '';
        for (var j = 0; j < this.items.length; j++) {
            dotsHtml += '<div class="slider-dot ' + (j === 0 ? 'active' : '') + '" onclick="HeroSlider.goTo(' + j + ')"></div>';
        }
        if (this.dotsContainer) {
            this.dotsContainer.innerHTML = dotsHtml;
        }
        
        this.updatePosition();
    },

    goTo: function(index) {
        if (index < 0) index = this.items.length - 1;
        if (index >= this.items.length) index = 0;
        
        this.currentIndex = index;
        this.updatePosition();
        this.resetAutoPlay();
    },

    next: function() {
        this.goTo(this.currentIndex + 1);
    },

    prev: function() {
        this.goTo(this.currentIndex - 1);
    },

    updatePosition: function() {
        // Move container
        if (this.container) {
            this.container.style.transform = 'translateX(' + (this.currentIndex * -100) + '%)';
        }
        
        // Update slides
        var slides = this.container.querySelectorAll('.slider-item');
        for (var i = 0; i < slides.length; i++) {
            slides[i].classList.remove('active');
        }
        if (slides[this.currentIndex]) {
            slides[this.currentIndex].classList.add('active');
        }
        
        // Update dots
        if (this.dotsContainer) {
            var dots = this.dotsContainer.querySelectorAll('.slider-dot');
            for (var j = 0; j < dots.length; j++) {
                dots[j].classList.remove('active');
            }
            if (dots[this.currentIndex]) {
                dots[this.currentIndex].classList.add('active');
            }
        }
        
        // Reset progress
        if (this.progressBar) {
            this.progressBar.style.width = '0%';
        }
    },

    startAutoPlay: function() {
        var self = this;
        this.stopAutoPlay();
        
        // Progress animation
        var startTime = Date.now();
        this.progressTimer = setInterval(function() {
            if (self.isPaused) return;
            
            var elapsed = Date.now() - startTime;
            var progress = (elapsed / self.slideDuration) * 100;
            
            if (self.progressBar) {
                self.progressBar.style.width = Math.min(progress, 100) + '%';
            }
            
            if (elapsed >= self.slideDuration) {
                self.next();
                startTime = Date.now();
            }
        }, 50);
    },

    stopAutoPlay: function() {
        if (this.progressTimer) {
            clearInterval(this.progressTimer);
            this.progressTimer = null;
        }
    },

    resetAutoPlay: function() {
        this.stopAutoPlay();
        this.startAutoPlay();
    },

    setupTouch: function() {
        var self = this;
        var slider = document.getElementById('hero-slider');
        if (!slider) return;
        
        var startX = 0;
        var isDragging = false;
        
        slider.addEventListener('touchstart', function(e) {
            startX = e.touches[0].clientX;
            isDragging = true;
            self.isPaused = true;
        }, { passive: true });
        
        slider.addEventListener('touchmove', function(e) {
            if (!isDragging) return;
        }, { passive: true });
        
        slider.addEventListener('touchend', function(e) {
            if (!isDragging) return;
            isDragging = false;
            
            var endX = e.changedTouches[0].clientX;
            var diff = startX - endX;
            
            if (Math.abs(diff) > 50) {
                if (diff > 0) {
                    self.next();
                } else {
                    self.prev();
                }
            }
            
            setTimeout(function() {
                self.isPaused = false;
            }, 1000);
        }, { passive: true });
        
        // Mouse hover pause
        slider.addEventListener('mouseenter', function() {
            self.isPaused = true;
        });
        
        slider.addEventListener('mouseleave', function() {
            self.isPaused = false;
        });
    },

    setupKeyboard: function() {
        var self = this;
        document.addEventListener('keydown', function(e) {
            var slider = document.getElementById('hero-slider');
            if (!slider || slider.offsetParent === null) return;
            
            if (e.key === 'ArrowLeft') {
                self.prev();
            } else if (e.key === 'ArrowRight') {
                self.next();
            }
        });
    }
};