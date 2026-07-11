document.addEventListener('DOMContentLoaded', () => {
    // Active Navigation Highlighting
    const currentPath = window.location.pathname;
    const navItems = document.querySelectorAll('.admin-nav-item');

    navItems.forEach(item => {
        const link = item.querySelector('a');
        if (link) {
            const href = link.getAttribute('href');
            // Check if the current pathname ends with or includes the link path
            if (currentPath.includes(href) || (href.includes('dashboard.php') && currentPath.endsWith('/admin/'))) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        }
    });

    // Add subtle micro-animations using GSAP (optional, checks if loaded)
    if (typeof gsap !== 'undefined') {
        // Fade in panel elements nicely
        gsap.from('.admin-panel', {
            opacity: 0,
            y: 15,
            duration: 0.4,
            stagger: 0.1,
            ease: 'power2.out'
        });

        // Fade in stat cards nicely
        gsap.from('.admin-stat-card', {
            opacity: 0,
            y: 10,
            duration: 0.4,
            stagger: 0.05,
            ease: 'power2.out'
        });
    }
});
