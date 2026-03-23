// UI Controller for handling user interactions

class UIController {
    constructor(simulation) {
        this.simulation = simulation;
        this.setupEventListeners();
        this.setupUI();
    }

    setupEventListeners() {
        // Play/Pause button
        const playPauseBtn = document.getElementById('play-pause');
        playPauseBtn.addEventListener('click', () => {
            const isRunning = this.simulation.togglePlayPause();
            playPauseBtn.textContent = isRunning ? 'Pause' : 'Play';
        });

        // Reset button
        const resetBtn = document.getElementById('reset');
        resetBtn.addEventListener('click', () => {
            this.simulation.reset();
            this.showNotification('Simulation reset');
        });

        // Add obstacle button
        const addObstacleBtn = document.getElementById('add-obstacle');
        addObstacleBtn.addEventListener('click', () => {
            this.simulation.addObstacle('sphere');
            this.showNotification('Sphere obstacle added');
        });

        // Clear obstacles button
        const clearObstaclesBtn = document.getElementById('clear-obstacles');
        clearObstaclesBtn.addEventListener('click', () => {
            this.simulation.clearObstacles();
            this.showNotification('All obstacles cleared');
        });

        // Parameter sliders with debounced updates
        this.setupSlider('particle-count', 'particle-count-value', (value) => {
            this.simulation.updateParameter('particleCount', parseInt(value));
        }, 100);

        this.setupSlider('viscosity', 'viscosity-value', (value) => {
            this.simulation.updateParameter('viscosity', parseFloat(value));
        }, 50);

        this.setupSlider('gravity', 'gravity-value', (value) => {
            this.simulation.updateParameter('gravity', parseFloat(value));
        }, 50);

        this.setupSlider('rain-intensity', 'rain-intensity-value', (value) => {
            this.simulation.updateParameter('rainIntensity', parseInt(value));
        }, 100);

        this.setupSlider('smoothing-radius', 'smoothing-radius-value', (value) => {
            this.simulation.updateParameter('smoothingRadius', parseFloat(value));
        }, 100);

        // Keyboard shortcuts
        this.setupKeyboardShortcuts();

        // Mouse interactions for obstacle placement
        this.setupMouseInteractions();
    }

    setupSlider(sliderId, valueId, callback, debounceMs = 50) {
        const slider = document.getElementById(sliderId);
        const valueDisplay = document.getElementById(valueId);
        
        const debouncedCallback = Utils.debounce(callback, debounceMs);
        
        slider.addEventListener('input', (e) => {
            const value = e.target.value;
            valueDisplay.textContent = value;
            debouncedCallback(value);
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Prevent shortcuts when typing in inputs
            if (e.target.tagName === 'INPUT') return;

            switch(e.key.toLowerCase()) {
                case ' ':
                    e.preventDefault();
                    const playPauseBtn = document.getElementById('play-pause');
                    playPauseBtn.click();
                    break;
                case 'r':
                    this.simulation.reset();
                    this.showNotification('Simulation reset (R key)');
                    break;
                case 's':
                    this.simulation.addObstacle('sphere');
                    this.showNotification('Sphere added (S key)');
                    break;
                case 'b':
                    this.simulation.addObstacle('box');
                    this.showNotification('Box added (B key)');
                    break;
                case 'c':
                    this.simulation.clearObstacles();
                    this.showNotification('Obstacles cleared (C key)');
                    break;
                case '1':
                    this.simulation.obstacleManager.createObstacleArrangement('wall');
                    this.showNotification('Wall arrangement created (1 key)');
                    break;
                case '2':
                    this.simulation.obstacleManager.createObstacleArrangement('pyramid');
                    this.showNotification('Pyramid arrangement created (2 key)');
                    break;
                case '3':
                    this.simulation.obstacleManager.createObstacleArrangement('tunnel');
                    this.showNotification('Tunnel arrangement created (3 key)');
                    break;
                case '4':
                    this.simulation.obstacleManager.createObstacleArrangement('stairs');
                    this.showNotification('Stairs arrangement created (4 key)');
                    break;
                case '0':
                    this.simulation.obstacleManager.createObstacleArrangement('default');
                    this.showNotification('Default arrangement created (0 key)');
                    break;
            }
        });
    }

    setupMouseInteractions() {
        const canvas = document.getElementById('simulation-canvas');
        let isShiftPressed = false;

        // Track shift key for obstacle placement mode
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Shift') isShiftPressed = true;
        });

        document.addEventListener('keyup', (e) => {
            if (e.key === 'Shift') isShiftPressed = false;
        });

        // Click to place obstacle when shift is held
        canvas.addEventListener('click', (e) => {
            if (!isShiftPressed) return;

            // Get mouse position in 3D space
            const mouse = new THREE.Vector2();
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

            // Raycast to find intersection point
            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(mouse, this.simulation.camera);

            // Create a plane at y = -3 (ground level)
            const planeGeometry = new THREE.PlaneGeometry(100, 100);
            const planeMaterial = new THREE.MeshBasicMaterial({ visible: false });
            const plane = new THREE.Mesh(planeGeometry, planeMaterial);
            plane.rotation.x = -Math.PI / 2;
            plane.position.y = -3;

            const intersects = raycaster.intersectObject(plane);
            
            if (intersects.length > 0) {
                const point = intersects[0].point;
                this.simulation.obstacleManager.addSphere(point, Utils.random(0.5, 1.5));
                this.showNotification('Sphere placed at click position');
            }
        });

        // Add visual feedback for shift+click mode
        canvas.addEventListener('mousemove', (e) => {
            if (isShiftPressed) {
                canvas.style.cursor = 'crosshair';
            } else {
                canvas.style.cursor = 'default';
            }
        });
    }

    setupUI() {
        // Add tooltips and help text
        this.addTooltips();
        
        // Add preset buttons
        this.addPresetButtons();
        
        // Add performance stats
        this.addPerformanceStats();
    }

    addTooltips() {
        const tooltips = {
            'particle-count': 'Number of fluid particles in the simulation',
            'viscosity': 'Fluid thickness - higher values make the fluid more syrupy',
            'gravity': 'Downward force affecting the particles',
            'rain-intensity': 'How many new particles are generated per second',
            'smoothing-radius': 'Radius of influence for particle interactions'
        };

        for (let [id, text] of Object.entries(tooltips)) {
            const element = document.getElementById(id);
            if (element) {
                element.title = text;
            }
        }
    }

    addPresetButtons() {
        const controlsDiv = document.getElementById('controls');
        const presetSection = document.createElement('div');
        presetSection.className = 'preset-section';
        presetSection.innerHTML = `
            <h3>Presets</h3>
            <div class="preset-buttons">
                <button id="preset-water" class="preset-btn">Water</button>
                <button id="preset-honey" class="preset-btn">Honey</button>
                <button id="preset-gas" class="preset-btn">Gas</button>
                <button id="preset-heavy-rain" class="preset-btn">Heavy Rain</button>
            </div>
        `;
        
        controlsDiv.insertBefore(presetSection, controlsDiv.querySelector('.info'));

        // Add preset functionality
        document.getElementById('preset-water').addEventListener('click', () => {
            this.applyPreset('water');
        });

        document.getElementById('preset-honey').addEventListener('click', () => {
            this.applyPreset('honey');
        });

        document.getElementById('preset-gas').addEventListener('click', () => {
            this.applyPreset('gas');
        });

        document.getElementById('preset-heavy-rain').addEventListener('click', () => {
            this.applyPreset('heavy-rain');
        });
    }

    applyPreset(presetName) {
        const presets = {
            'water': {
                viscosity: 0.01,
                gravity: 9.8,
                rainIntensity: 5,
                smoothingRadius: 0.5
            },
            'honey': {
                viscosity: 0.08,
                gravity: 9.8,
                rainIntensity: 2,
                smoothingRadius: 0.6
            },
            'gas': {
                viscosity: 0.001,
                gravity: 2,
                rainIntensity: 10,
                smoothingRadius: 0.8
            },
            'heavy-rain': {
                viscosity: 0.01,
                gravity: 15,
                rainIntensity: 20,
                smoothingRadius: 0.4
            }
        };

        const preset = presets[presetName];
        if (!preset) return;

        // Apply preset values
        for (let [param, value] of Object.entries(preset)) {
            this.simulation.updateParameter(param, value);
            
            // Update UI sliders
            const sliderId = param.replace(/([A-Z])/g, '-$1').toLowerCase();
            const slider = document.getElementById(sliderId);
            const valueDisplay = document.getElementById(sliderId + '-value');
            
            if (slider && valueDisplay) {
                slider.value = value;
                valueDisplay.textContent = value;
            }
        }

        this.showNotification(`${presetName.charAt(0).toUpperCase() + presetName.slice(1)} preset applied`);
    }

    addPerformanceStats() {
        const infoDiv = document.querySelector('.info');
        const additionalStats = document.createElement('div');
        additionalStats.className = 'additional-stats';
        additionalStats.innerHTML = `
            <p>Physics Time: <span id="physics-time">0</span>ms</p>
            <p>Render Time: <span id="render-time">0</span>ms</p>
            <p>Memory Usage: <span id="memory-usage">0</span>MB</p>
        `;
        
        infoDiv.appendChild(additionalStats);
    }

    showNotification(message, duration = 2000) {
        // Remove existing notification if any
        const existing = document.querySelector('.notification');
        if (existing) {
            existing.remove();
        }

        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(102, 126, 234, 0.9);
            color: white;
            padding: 12px 24px;
            border-radius: 6px;
            font-weight: 600;
            z-index: 1000;
            animation: slideDown 0.3s ease-out;
        `;

        // Add animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideDown {
                from {
                    opacity: 0;
                    transform: translateX(-50%) translateY(-20px);
                }
                to {
                    opacity: 1;
                    transform: translateX(-50%) translateY(0);
                }
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(notification);

        // Remove after duration
        setTimeout(() => {
            notification.style.animation = 'slideDown 0.3s ease-out reverse';
            setTimeout(() => notification.remove(), 300);
        }, duration);
    }

    // Update additional performance stats
    updatePerformanceStats(physicsTime, renderTime, memoryUsage) {
        const physicsTimeEl = document.getElementById('physics-time');
        const renderTimeEl = document.getElementById('render-time');
        const memoryUsageEl = document.getElementById('memory-usage');

        if (physicsTimeEl) physicsTimeEl.textContent = physicsTime.toFixed(2);
        if (renderTimeEl) renderTimeEl.textContent = renderTime.toFixed(2);
        if (memoryUsageEl) memoryUsageEl.textContent = memoryUsage.toFixed(1);
    }

    // Show help modal
    showHelp() {
        const helpContent = `
            <h3>Keyboard Shortcuts</h3>
            <ul>
                <li><strong>Space</strong> - Play/Pause simulation</li>
                <li><strong>R</strong> - Reset simulation</li>
                <li><strong>S</strong> - Add sphere obstacle</li>
                <li><strong>B</strong> - Add box obstacle</li>
                <li><strong>C</strong> - Clear all obstacles</li>
                <li><strong>Shift + Click</strong> - Place obstacle at mouse position</li>
                <li><strong>1-4</strong> - Load obstacle arrangements</li>
                <li><strong>0</strong> - Default arrangement</li>
            </ul>
            <h3>Tips</h3>
            <ul>
                <li>Adjust parameters to see different fluid behaviors</li>
                <li>Higher viscosity = thicker fluid (like honey)</li>
                <li>Lower smoothing radius = better performance but less smooth</li>
                <li>Use presets for quick configuration changes</li>
            </ul>
        `;

        this.showModal('Help - Fluid Simulation', helpContent);
    }

    showModal(title, content) {
        // Remove existing modal if any
        const existing = document.querySelector('.modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${title}</h2>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    ${content}
                </div>
            </div>
        `;

        // Add modal styles
        const style = document.createElement('style');
        style.textContent = `
            .modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 2000;
            }
            .modal-content {
                background: white;
                border-radius: 12px;
                max-width: 500px;
                max-height: 80vh;
                overflow-y: auto;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
            }
            .modal-header {
                padding: 20px;
                border-bottom: 1px solid #eee;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .modal-header h2 {
                margin: 0;
                color: #333;
            }
            .modal-close {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #666;
            }
            .modal-body {
                padding: 20px;
                color: #555;
            }
            .modal-body ul {
                margin: 10px 0;
                padding-left: 20px;
            }
            .modal-body li {
                margin: 5px 0;
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(modal);

        // Close modal handlers
        const closeBtn = modal.querySelector('.modal-close');
        closeBtn.addEventListener('click', () => modal.remove());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
}
