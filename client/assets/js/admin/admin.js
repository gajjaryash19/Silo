document.addEventListener('DOMContentLoaded', () => {
    const currentPath = window.location.pathname.toLowerCase();
    const navItems = document.querySelectorAll('.admin-nav-item');
    let hasActiveInDom = false;
    navItems.forEach(item => {
        if (item.classList.contains('active')) {
            hasActiveInDom = true;
        }
    });
    if (!hasActiveInDom) {
        navItems.forEach(item => {
            const pageData = item.getAttribute('data-page');
            const link = item.querySelector('a');
            if (pageData && currentPath.includes('/' + pageData.toLowerCase())) {
                item.classList.add('active');
            } else if (link) {
                const href = link.getAttribute('href') || '';
                const cleanHref = href.replace(/^(\.\.\/)+/, '').toLowerCase();
                if (cleanHref && currentPath.includes(cleanHref)) {
                    item.classList.add('active');
                }
            }
        });
    }
    if (typeof gsap !== 'undefined') {
        gsap.from('.admin-card', {
            opacity: 0,
            y: 12,
            duration: 0.35,
            stagger: 0.08,
            ease: 'power2.out'
        });
        gsap.from('.admin-stat-card', {
            opacity: 0,
            y: 8,
            duration: 0.35,
            stagger: 0.05,
            ease: 'power2.out'
        });
    }
});
