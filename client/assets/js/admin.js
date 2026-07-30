document.addEventListener('DOMContentLoaded', () => {
    
    const currentPath = window.location.pathname;
    const navItems = document.querySelectorAll('.admin-nav-item');

    navItems.forEach(item => {
        const link = item.querySelector('a');
        if (link) {
            const href = link.getAttribute('href');
            
            if (currentPath.includes(href) || (href.includes('dashboard.php') && currentPath.endsWith('/admin/'))) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        }
    });

    if (typeof gsap !== 'undefined') {
        
        gsap.from('.admin-panel', {
            opacity: 0,
            y: 15,
            duration: 0.4,
            stagger: 0.1,
            ease: 'power2.out'
        });

        gsap.from('.admin-stat-card', {
            opacity: 0,
            y: 10,
            duration: 0.4,
            stagger: 0.05,
            ease: 'power2.out'
        });
    }
});