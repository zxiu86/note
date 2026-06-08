/**
 * CINE LINK - UI HANDLER
 * نسخة نظيفة بدون Explorer
 */

var UI = {
    init: function() {
        console.log('✅ واجهة CINE LINK جاهزة للعمل');
    },

    navigate: function(pageId) {
        var pages = document.querySelectorAll('.page');
        pages.forEach(p => p.style.display = 'none');
        
        var target = document.getElementById('page-' + pageId);
        if (target) {
            target.style.display = 'block';
            window.scrollTo(0, 0);
        }
        
        // تحديث حالة الأزرار في النافبار
        document.querySelectorAll('.nav-item, .nav-btn').forEach(btn => {
            btn.classList.remove('active');
            if(btn.getAttribute('data-page') === pageId) {
                btn.classList.add('active');
            }
        });
    },

    showToast: function(msg) {
        var toast = document.getElementById('toast');
        var toastMsg = document.getElementById('toast-message');
        if (toast && toastMsg) {
            toastMsg.textContent = msg;
            toast.classList.add('show');
            setTimeout(() => { 
                toast.classList.remove('show'); 
            }, 3000);
        }
    }
};
