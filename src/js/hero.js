// src/js/hero.js

window.addEventListener('load', () => {
  // 1. EFECTO SCROLL DEL NAVBAR
  const navbar = document.getElementById('main-navbar');
  if (navbar) {
    const onScroll = () => {
      const scrolled = window.scrollY > 50;
      navbar.classList.toggle('scrolled', scrolled);
      navbar.classList.toggle('navbar-light', scrolled);
      navbar.classList.toggle('navbar-dark', !scrolled);
    };
    window.addEventListener('scroll', onScroll);
    onScroll();
  }

  // 2. INICIALIZAR CARRUSEL
  const carouselElement = document.getElementById('hero-carousel');
  if (!carouselElement || typeof window.bootstrap === 'undefined') return;

  const carousel = new window.bootstrap.Carousel(carouselElement, {
    interval: 5000,
    pause: false,
    ride: false, // lo arrancamos nosotros con cycle()
    touch: true
  });

  const indicators = carouselElement.querySelectorAll('.carousel-indicators button');

  // 3. REINICIAR EL ANILLO DEL INDICADOR ACTIVO
  const restartRing = (index) => {
    indicators.forEach((btn, i) => {
      const circle = btn.querySelector('.progress-ring__circle');
      if (!circle) return;
      circle.style.animation = 'none';
      if (i === index) {
        void circle.getBoundingClientRect(); // fuerza reflow
        circle.style.animation = '';
      }
    });
  };

  // Bootstrap gestiona la clase .active de los botones;
  // nosotros solo reiniciamos la animación al empezar cada cambio.
  carouselElement.addEventListener('slide.bs.carousel', (e) => {
    restartRing(e.to);
  });

  restartRing(0);
  carousel.cycle();
  
});