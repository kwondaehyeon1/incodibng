// 1. Initialize Lucide Icons
lucide.createIcons();

// 2. Inject SVG Gradient Definition for Rainbow Icons
const injectGradient = () => {
    const svgDefs = `
    <svg style="width:0;height:0;position:absolute;" aria-hidden="true" focusable="false">
      <linearGradient id="rainbow-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ff0055" />
        <stop offset="25%" stop-color="#ffaa00" />
        <stop offset="50%" stop-color="#00ffaa" />
        <stop offset="75%" stop-color="#0055ff" />
        <stop offset="100%" stop-color="#aa00ff" />
      </linearGradient>
    </svg>
    `;
    document.body.insertAdjacentHTML('afterbegin', svgDefs);
};

// 3. Navbar scroll effect
const setupNavbar = () => {
    const navbar = document.querySelector('.navbar');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.add('scrolled'); // Always keep slight visual or adjust smoothly
            if(window.scrollY > 50) {
                navbar.style.background = 'rgba(10, 10, 15, 0.8)';
            } else {
                navbar.style.background = 'transparent';
                navbar.classList.remove('scrolled');
            }
        }
    });

    // Make smooth scrolling for anchor links
    document.querySelectorAll('.nav-links a').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
};

document.addEventListener('DOMContentLoaded', () => {
    injectGradient();
    setupNavbar();
});
