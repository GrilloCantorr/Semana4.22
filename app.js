/**
 * ================================================
 * ANIMACIÓN CANVAS INTERACTIVA - ES6+ MODERNO
 * ================================================
 * 
 * PATRÓN: IIFE (Immediately Invoked Function Expression)
 * - Encapsula todo el código en un scope privado
 * - Previene contaminación del scope global
 * - Permite exponer una API pública mediante return
 */

const AnimationEngine = (() => {
    // ╔═══════════════════════════════════════════════════════╗
    // ║ ESTADO PRIVADO - CLOSURES RETENDRÁN ACCESO A ESTO    ║
    // ╚═══════════════════════════════════════════════════════╝
    
    // Canvas y contexto
    const canvas = document.getElementById('animationCanvas');
    const ctx = canvas.getContext('2d');
    
    // Array para almacenar partículas (estado mutable)
    let particles = [];
    
    // Estado de la animación - CLOSURE: las funciones internas acceden a esto
    const gameState = {
        isRunning: false,
        isPaused: false,
        frameCount: 0,
        lastFrameTime: 0,
        startTime: 0,
        animationId: null,
        deltaTime: 0, // Delta time en segundos para movimiento independiente de FPS
    };
    
    // Configuración de la animación - CLOSURE: modificable desde event listeners
    const config = {
        speed: 1,
        size: 30,
        quantity: 5,
        gravity: true,
        showTrail: true,
        bounceCollisions: true,
        gravityForce: 0.3, // pixels/frame²
        friction: 0.98,
        bounce: 0.7,
        trailOpacity: 0.15,
    };
    
    // Métricas de rendimiento
    const metrics = {
        frameTimings: [],
        maxFrameTimings: 60, // Muestreo de últimos 60 frames
        avgFps: 0,
    };
    
    // ╔═══════════════════════════════════════════════════════╗
    // ║ CLASE PARTICULA - Encapsulación de objeto de juego   ║
    // ╚═══════════════════════════════════════════════════════╝
    
    class Particle {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.vx = (Math.random() - 0.5) * 8; // Velocidad X
            this.vy = (Math.random() - 0.5) * 8; // Velocidad Y
            this.radius = config.size / 2;
            this.mass = this.radius; // Masa afecta colisiones
            this.color = this._randomColor();
            this.trail = []; // Historial de posiciones para rastro
        }
        
        /**
         * CLOSURE: Accede a 'config', 'canvas' desde scope externo
         * UPDATE: Actualiza posición basada en delta time
         */
        update(dt) {
            // Aplicar velocidad multiplicada por delta time (independiente de FPS)
            this.x += this.vx * this.speed * dt;
            this.y += this.vy * this.speed * dt;
            
            // Aplicar gravedad si está habilitada
            if (config.gravity) {
                this.vy += config.gravityForce * dt * 10;
            }
            
            // Aplicar fricción
            this.vx *= config.friction;
            this.vy *= config.friction;
            
            // Guardar posición en trail para rastro visual
            if (config.showTrail) {
                this.trail.push({ x: this.x, y: this.y });
                // Limitar longitud del trail para optimización
                if (this.trail.length > 20) {
                    this.trail.shift(); // IIFE closure: this.trail es privado
                }
            }
            
            // Detección de colisiones con bordes del canvas
            this._checkBoundaryCollision();
        }
        
        /**
         * CLOSURE: Accede a 'canvas' desde scope externo
         * Detecta y maneja colisiones con los bordes del canvas
         */
        _checkBoundaryCollision() {
            const padding = this.radius;
            
            // Colisión con borde izquierdo/derecho
            if (this.x - padding <= 0) {
                this.x = padding;
                this.vx *= -config.bounce;
            }
            if (this.x + padding >= canvas.width) {
                this.x = canvas.width - padding;
                this.vx *= -config.bounce;
            }
            
            // Colisión con borde superior/inferior
            if (this.y - padding <= 0) {
                this.y = padding;
                this.vy *= -config.bounce;
            }
            if (this.y + padding >= canvas.height) {
                this.y = canvas.height - padding;
                this.vy *= -config.bounce;
            }
        }
        
        /**
         * CANVAS API: Dibuja la partícula en el canvas
         * Incluye rastro si está habilitado
         */
        draw(ctx) {
            // Dibujar rastro si está habilitado
            if (config.showTrail && this.trail.length > 1) {
                ctx.strokeStyle = `rgba(${this._hexToRgb(this.color)}, ${config.trailOpacity})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(this.trail[0].x, this.trail[0].y);
                
                for (let i = 1; i < this.trail.length; i++) {
                    ctx.lineTo(this.trail[i].x, this.trail[i].y);
                }
                ctx.stroke();
            }
            
            // Dibujar círculo principal
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Borde del círculo
            ctx.strokeStyle = `rgba(255, 255, 255, 0.5)`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        /**
         * CLOSURE: Accede a 'config'
         * Calcula velocidad basada en config.speed
         */
        get speed() {
            return config.speed;
        }
        
        /**
         * Utilidad: Convierte color hex a RGB
         */
        _hexToRgb(hex) {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            if (result) {
                return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`;
            }
            return '255, 255, 255';
        }
        
        /**
         * Genera color aleatorio para cada partícula
         */
        _randomColor() {
            const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE'];
            return colors[Math.floor(Math.random() * colors.length)];
        }
    }
    
    // ╔═══════════════════════════════════════════════════════╗
    // ║ FUNCIONES PRIVADAS - CLOSURES INTERNOS              ║
    // ╚═══════════════════════════════════════════════════════╝
    
    /**
     * ARROW FUNCTION: Inicializa o reinicia las partículas
     * CLOSURE: Accede a 'particles' (mutable) y 'config'
     */
    const initParticles = () => {
        particles = [];
        for (let i = 0; i < config.quantity; i++) {
            const x = Math.random() * (canvas.width - 100) + 50;
            const y = Math.random() * (canvas.height - 100) + 50;
            particles.push(new Particle(x, y));
        }
    };
    
    /**
     * CANVAS API + requestAnimationFrame LOOP
     * CLOSURE: Accede a gameState, particles, config, metrics
     * DELTA TIME: Asegura movimiento uniforme independiente de FPS
     */
    const animationLoop = (currentTime) => {
        // Calcular delta time en milisegundos
        if (gameState.lastFrameTime === 0) {
            gameState.lastFrameTime = currentTime;
        }
        const dt = (currentTime - gameState.lastFrameTime) / 1000; // Convertir a segundos
        gameState.deltaTime = dt;
        gameState.lastFrameTime = currentTime;
        
        // Limitar dt máximo para evitar saltos grandes (debugging)
        const clampedDt = Math.min(dt, 0.1);
        
        // ─────────────────────────────────────────────────────
        // CANVAS: Limpiar canvas para nuevo frame
        // ─────────────────────────────────────────────────────
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Dibujar fondo sutil con rastro
        ctx.fillStyle = 'rgba(26, 35, 50, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // ─────────────────────────────────────────────────────
        // ACTUALIZAR Y DIBUJAR PARTÍCULAS
        // ─────────────────────────────────────────────────────
        particles.forEach((particle) => {
            particle.update(clampedDt);
            particle.draw(ctx);
        });
        
        // ─────────────────────────────────────────────────────
        // DETECCIÓN DE COLISIONES ENTRE PARTÍCULAS (opcional)
        // ─────────────────────────────────────────────────────
        if (config.bounceCollisions) {
            _checkParticleCollisions();
        }
        
        // ─────────────────────────────────────────────────────
        // ACTUALIZAR MÉTRICAS Y ESTADÍSTICAS
        // ─────────────────────────────────────────────────────
        gameState.frameCount++;
        _updateMetrics(dt);
        _updateUI();
        
        // ─────────────────────────────────────────────────────
        // SOLICITAR SIGUIENTE FRAME - EVENT LOOP
        // ─────────────────────────────────────────────────────
        // requestAnimationFrame se sincroniza con refresh rate del monitor (~60 FPS)
        // Mejor que setInterval para animaciones
        if (gameState.isRunning && !gameState.isPaused) {
            gameState.animationId = requestAnimationFrame(animationLoop);
        }
    };
    
    /**
     * DETECCIÓN DE COLISIONES entre partículas
     * CLOSURE: Accede a 'particles'
     * O(n²) pero acceptable para cantidad pequeña de partículas
     */
    const _checkParticleCollisions = () => {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const p1 = particles[i];
                const p2 = particles[j];
                
                // Calcular distancia entre centros
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const minDistance = p1.radius + p2.radius;
                
                // Si colisionan
                if (distance < minDistance) {
                    _resolveCollision(p1, p2, distance, minDistance);
                }
            }
        }
    };
    
    /**
     * Resuelve colisión elástica entre dos partículas
     * CLOSURE: Accede a 'config'
     */
    const _resolveCollision = (p1, p2, distance, minDistance) => {
        // Vector normal de colisión
        const nx = (p2.x - p1.x) / distance;
        const ny = (p2.y - p1.y) / distance;
        
        // Velocidad relativa
        const dvx = p2.vx - p1.vx;
        const dvy = p2.vy - p1.vy;
        
        // Velocidad relativa en dirección de colisión
        const dvn = dvx * nx + dvy * ny;
        
        // No resolver si se están separando
        if (dvn >= 0) return;
        
        // Impulso (simplificado)
        const impulse = dvn * config.bounce;
        
        p1.vx += impulse * nx;
        p1.vy += impulse * ny;
        p2.vx -= impulse * nx;
        p2.vy -= impulse * ny;
        
        // Separar partículas para evitar overlap
        const overlap = minDistance - distance;
        const separationX = (overlap / 2) * nx;
        const separationY = (overlap / 2) * ny;
        
        p1.x -= separationX;
        p1.y -= separationY;
        p2.x += separationX;
        p2.y += separationY;
    };
    
    /**
     * Actualiza métricas de rendimiento
     * CLOSURE: Accede a 'metrics', 'gameState'
     */
    const _updateMetrics = (dt) => {
        const fps = 1 / dt;
        metrics.frameTimings.push(fps);
        
        if (metrics.frameTimings.length > metrics.maxFrameTimings) {
            metrics.frameTimings.shift();
        }
        
        // Calcular promedio FPS
        const sum = metrics.frameTimings.reduce((a, b) => a + b, 0);
        metrics.avgFps = Math.round(sum / metrics.frameTimings.length);
    };
    
    /**
     * Actualiza elementos de UI en el DOM
     * CLOSURE: Accede a 'gameState', 'particles', 'metrics'
     * MANIPULACIÓN DOM: querySelector, textContent, classList
     */
    const _updateUI = () => {
        // FPS Counter
        const fpsCounter = document.getElementById('fpsCounter');
        fpsCounter.textContent = `FPS: ${metrics.avgFps}`;
        
        // Estadísticas
        document.getElementById('frameCount').textContent = gameState.frameCount;
        document.getElementById('elapsedTime').textContent = 
            Math.round((Date.now() - gameState.startTime) / 10) / 100;
        document.getElementById('activeObjects').textContent = particles.length;
    };
    
    /**
     * Detiene la animación y limpia recursos
     * CLOSURE: Accede a 'gameState'
     * OPTIMIZACIÓN: cancelAnimationFrame previene fugas de memoria
     */
    const _stopAnimation = () => {
        if (gameState.animationId !== null) {
            cancelAnimationFrame(gameState.animationId);
            gameState.animationId = null;
        }
        gameState.isRunning = false;
        gameState.isPaused = false;
    };
    
    // ╔═══════════════════════════════════════════════════════╗
    // ║ EVENT LISTENERS - Arrow Functions para 'this' lexical ║
    // ╚═══════════════════════════════════════════════════════╝
    
    /**
     * ARROW FUNCTION: Preserva 'this' del scope externo (innecesario aquí pero best practice)
     * EVENT LOOP: Los eventos se manejan en la Event Queue
     * CLOSURE: El handler accede a 'gameState', 'particles', etc.
     */
    const _setupEventListeners = () => {
        // Botones de control
        document.getElementById('startBtn').addEventListener('click', () => {
            if (!gameState.isRunning) {
                gameState.isRunning = true;
                gameState.isPaused = false;
                gameState.startTime = Date.now() - (gameState.frameCount * 16.67); // Aprox 60 FPS
                gameState.lastFrameTime = 0;
                document.getElementById('animationState').textContent = '▶ Ejecutándose';
                gameState.animationId = requestAnimationFrame(animationLoop);
            }
        });
        
        document.getElementById('pauseBtn').addEventListener('click', () => {
            if (gameState.isRunning) {
                gameState.isPaused = !gameState.isPaused;
                const stateText = gameState.isPaused ? '⏸ Pausado' : '▶ Ejecutándose';
                document.getElementById('animationState').textContent = stateText;
                
                if (!gameState.isPaused) {
                    gameState.lastFrameTime = 0;
                    gameState.animationId = requestAnimationFrame(animationLoop);
                }
            }
        });
        
        document.getElementById('resetBtn').addEventListener('click', () => {
            _stopAnimation();
            initParticles();
            gameState.frameCount = 0;
            gameState.lastFrameTime = 0;
            metrics.frameTimings = [];
            document.getElementById('animationState').textContent = 'Detenido';
            document.getElementById('frameCount').textContent = '0';
            document.getElementById('elapsedTime').textContent = '0';
            
            // Limpiar canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        });
        
        // Controles deslizantes - CLOSURE: acceden a 'config'
        document.getElementById('speedSlider').addEventListener('input', (e) => {
            config.speed = parseFloat(e.target.value);
            document.getElementById('speedValue').textContent = config.speed.toFixed(1);
        });
        
        document.getElementById('sizeSlider').addEventListener('input', (e) => {
            config.size = parseInt(e.target.value);
            document.getElementById('sizeValue').textContent = config.size;
            // Reinicializar partículas con nuevo tamaño
            particles.forEach(p => p.radius = config.size / 2);
        });
        
        document.getElementById('quantitySlider').addEventListener('input', (e) => {
            config.quantity = parseInt(e.target.value);
            document.getElementById('quantityValue').textContent = config.quantity;
            if (gameState.isRunning) {
                initParticles(); // Reinicializar si está corriendo
            }
        });
        
        // Checkboxes - CLOSURE: acceden a 'config'
        document.getElementById('gravityToggle').addEventListener('change', (e) => {
            config.gravity = e.target.checked;
        });
        
        document.getElementById('trailToggle').addEventListener('change', (e) => {
            config.showTrail = e.target.checked;
            if (!e.target.checked) {
                // Limpiar trails existentes
                particles.forEach(p => p.trail = []);
            }
        });
        
        document.getElementById('bounceToggle').addEventListener('change', (e) => {
            config.bounceCollisions = e.target.checked;
        });
        
        // Listener para redimensionar canvas
        window.addEventListener('resize', () => {
            // Ajustar canvas al tamaño de la ventana si es necesario
            // Por ahora, tamaño fijo en HTML
        });
        
        // PREVENCIÓN DE FUGAS DE MEMORIA:
        // Cuando la página se descarga, limpiar resources
        window.addEventListener('beforeunload', () => {
            _stopAnimation();
            particles = [];
            metrics.frameTimings = [];
            console.log('✅ Recursos limpios: animationId cancelado, partículas y métricas vaciadas');
        });
    };
    
    // ╔═══════════════════════════════════════════════════════╗
    // ║ API PÚBLICA - Return del IIFE                        ║
    // ╚═══════════════════════════════════════════════════════╝
    
    /**
     * Inicialización pública
     */
    const init = () => {
        console.log('🚀 Inicializando AnimationEngine...');
        console.log('📊 Closures activos:');
        console.log('  - gameState: Almacena estado de animación');
        console.log('  - config: Almacena configuración (modificable dinámicamente)');
        console.log('  - particles: Array de objetos Particle');
        console.log('  - metrics: Métricas de rendimiento');
        console.log('🎯 Usando requestAnimationFrame sincronizado con refresh rate del navegador');
        console.log('⚡ Delta time (dt) implementado para movimiento independiente de FPS');
        
        initParticles();
        _setupEventListeners();
        
        console.log('✅ AnimationEngine listo!');
    };
    
    // Retornar API pública - Solo estas funciones son accesibles desde fuera
    return {
        init,
        getGameState: () => ({ ...gameState }),
        getConfig: () => ({ ...config }),
        getParticles: () => particles,
        getMetrics: () => ({ ...metrics }),
    };
})(); // ← IIFE ejecutada inmediatamente

// ═══════════════════════════════════════════════════════════════════
// INICIALIZACIÓN CUANDO EL DOM ESTÁ LISTO
// ═══════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    AnimationEngine.init();
});

// ═══════════════════════════════════════════════════════════════════
// DEBUGGING - Exponer en consola para inspeccionar
// ═══════════════════════════════════════════════════════════════════

window.DEBUG_AnimationEngine = {
    getState: () => AnimationEngine.getGameState(),
    getConfig: () => AnimationEngine.getConfig(),
    getParticles: () => AnimationEngine.getParticles(),
    getMetrics: () => AnimationEngine.getMetrics(),
    logMemoryUsage: () => {
        if (performance.memory) {
            console.log(`📈 Memory Usage:
            - Usado: ${(performance.memory.usedJSHeapSize / 1048576).toFixed(2)} MB
            - Límite: ${(performance.memory.jsHeapSizeLimit / 1048576).toFixed(2)} MB
            - % Uso: ${((performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100).toFixed(2)}%`);
        }
    }
};

console.log('💡 Usa: DEBUG_AnimationEngine.getState(), getConfig(), getParticles(), getMetrics()');
console.log('💡 Para inspeccionar memoria: DEBUG_AnimationEngine.logMemoryUsage()');
