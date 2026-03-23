// Main fluid simulation class that orchestrates everything

class FluidSimulation {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        this.particleSystem = null;
        this.physics = null;
        this.obstacleManager = null;
        this.uiController = null;
        
        this.isRunning = true;
        this.clock = new THREE.Clock();
        this.fps = 60;
        this.frameCount = 0;
        this.lastFpsUpdate = 0;
        
        // Simulation parameters
        this.params = {
            particleCount: 300, // Reduced from 1000 for performance
            viscosity: 0.01,
            gravity: 9.8,
            rainIntensity: 5,
            smoothingRadius: 0.8, // Increased from 0.5 for more particle interaction
            bounds: {
                x: 10,
                y: 10,
                z: 10
            }
        };
        
        this.canvas = document.getElementById('simulation-canvas');
    }

    async init() {
        try {
            console.log('Initializing fluid simulation...');
            
            // Initialize Three.js scene
            this.setupScene();
            
            // Initialize simulation components
            this.physics = new SPHPhysics(this.params);
            this.particleSystem = new ParticleSystem(this.scene, this.params);
            this.obstacleManager = new ObstacleManager(this.scene);
            this.uiController = new UIController(this);
            
            // Set up initial particles
            this.particleSystem.createParticles(this.params.particleCount);
            
            // Add some default obstacles
            this.addDefaultObstacles();
            
            // Start animation loop
            this.animate();
            
            console.log('Fluid simulation initialized successfully!');
        } catch (error) {
            console.error('Failed to initialize fluid simulation:', error);
        }
    }

    setupScene() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
        this.scene.fog = new THREE.Fog(0x87CEEB, 10, 50);

        // Camera setup
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        this.camera.position.set(8, 6, 8);
        this.camera.lookAt(0, 0, 0);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ 
            canvas: this.canvas,
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 50;
        directionalLight.shadow.camera.left = -15;
        directionalLight.shadow.camera.right = 15;
        directionalLight.shadow.camera.top = 15;
        directionalLight.shadow.camera.bottom = -15;
        this.scene.add(directionalLight);

        // Ground plane
        const groundGeometry = new THREE.PlaneGeometry(20, 20);
        const groundMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x4a5568,
            transparent: true,
            opacity: 0.8
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -5;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Boundaries (invisible walls)
        this.createBoundaries();

        // Orbit controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2.1;
        this.controls.minDistance = 5;
        this.controls.maxDistance = 30;

        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());
    }

    createBoundaries() {
        const boundaryMaterial = new THREE.MeshBasicMaterial({ 
            visible: false 
        });

        // Create invisible boundary boxes
        const boundaries = [
            { pos: [0, 0, -this.params.bounds.z/2], size: [this.params.bounds.x, this.params.bounds.y, 0.1] }, // Back
            { pos: [0, 0, this.params.bounds.z/2], size: [this.params.bounds.x, this.params.bounds.y, 0.1] },  // Front
            { pos: [-this.params.bounds.x/2, 0, 0], size: [0.1, this.params.bounds.y, this.params.bounds.z] }, // Left
            { pos: [this.params.bounds.x/2, 0, 0], size: [0.1, this.params.bounds.y, this.params.bounds.z] },   // Right
        ];

        boundaries.forEach(boundary => {
            const geometry = new THREE.BoxGeometry(...boundary.size);
            const mesh = new THREE.Mesh(geometry, boundaryMaterial);
            mesh.position.set(...boundary.pos);
            mesh.userData.isBoundary = true;
            this.scene.add(mesh);
        });
    }

    addDefaultObstacles() {
        // Create a tilted channel for water to flow through
        this.createTiltedChannel();
        
        // Add some additional obstacles for interesting flow patterns
        this.obstacleManager.addSphere(new THREE.Vector3(-2, 0, 0), 0.8);
        this.obstacleManager.addSphere(new THREE.Vector3(1, -1, 0), 0.6);
    }

    createTiltedChannel() {
        // Create a tilted channel (pipe-like structure)
        const channelLength = 12;
        const channelWidth = 2;
        const channelHeight = 1.5;
        const tiltAngle = Math.PI / 8; // 22.5 degree tilt
        
        // Create channel walls using boxes
        const channelMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x4169E1, // Royal blue
            transparent: true,
            opacity: 0.7
        });
        
        // Bottom of channel
        const bottomGeometry = new THREE.BoxGeometry(channelLength, 0.2, channelWidth);
        const bottom = new THREE.Mesh(bottomGeometry, channelMaterial.clone());
        bottom.rotation.z = tiltAngle;
        bottom.position.set(0, -2, 0);
        bottom.castShadow = true;
        bottom.receiveShadow = true;
        this.scene.add(bottom);
        
        // Left wall
        const leftWallGeometry = new THREE.BoxGeometry(channelLength, channelHeight, 0.2);
        const leftWall = new THREE.Mesh(leftWallGeometry, channelMaterial.clone());
        leftWall.rotation.z = tiltAngle;
        leftWall.position.set(0, -2 + channelHeight/2, -channelWidth/2);
        leftWall.castShadow = true;
        leftWall.receiveShadow = true;
        this.scene.add(leftWall);
        
        // Right wall
        const rightWallGeometry = new THREE.BoxGeometry(channelLength, channelHeight, 0.2);
        const rightWall = new THREE.Mesh(rightWallGeometry, channelMaterial.clone());
        rightWall.rotation.z = tiltAngle;
        rightWall.position.set(0, -2 + channelHeight/2, channelWidth/2);
        rightWall.castShadow = true;
        rightWall.receiveShadow = true;
        this.scene.add(rightWall);
        
        // Add obstacles to the obstacle manager for collision detection
        // Bottom (as multiple box segments for better collision)
        for (let i = -4; i <= 4; i++) {
            const box = this.obstacleManager.addBox(
                new THREE.Vector3(i * Math.cos(tiltAngle), -2 + i * Math.sin(tiltAngle), 0),
                1.2, 0.2, channelWidth
            );
            // Rotate the collision box
            box.mesh.rotation.z = tiltAngle;
        }
        
        // Left wall segments
        for (let i = -4; i <= 4; i++) {
            const box = this.obstacleManager.addBox(
                new THREE.Vector3(i * Math.cos(tiltAngle), -2 + channelHeight/2 + i * Math.sin(tiltAngle), -channelWidth/2),
                1.2, channelHeight, 0.2
            );
            box.mesh.rotation.z = tiltAngle;
        }
        
        // Right wall segments
        for (let i = -4; i <= 4; i++) {
            const box = this.obstacleManager.addBox(
                new THREE.Vector3(i * Math.cos(tiltAngle), -2 + channelHeight/2 + i * Math.sin(tiltAngle), channelWidth/2),
                1.2, channelHeight, 0.2
            );
            box.mesh.rotation.z = tiltAngle;
        }
    }

    animate() {
        if (!this.isRunning) return;

        requestAnimationFrame(() => this.animate());

        const deltaTime = this.clock.getDelta();
        
        // Update FPS counter
        this.updateFPS(deltaTime);
        
        // Update physics
        this.physics.update(this.particleSystem.particles, this.obstacleManager.obstacles, deltaTime);
        
        // Update particle system
        this.particleSystem.update();
        
        // Update controls
        this.controls.update();
        
        // Render scene
        this.renderer.render(this.scene, this.camera);
        
        // Update UI
        this.updateUI();
    }

    updateFPS(deltaTime) {
        this.frameCount++;
        const now = performance.now();
        
        if (now - this.lastFpsUpdate >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsUpdate = now;
        }
    }

    updateUI() {
        if (this.frameCount % 10 === 0) { // Update UI every 10 frames
            document.getElementById('fps').textContent = this.fps;
            document.getElementById('particle-info').textContent = this.particleSystem.particles.length;
            document.getElementById('obstacle-info').textContent = this.obstacleManager.obstacles.length;
        }
    }

    onWindowResize() {
        const aspect = window.innerWidth / window.innerHeight;
        this.camera.aspect = aspect;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // UI control methods
    togglePlayPause() {
        this.isRunning = !this.isRunning;
        if (this.isRunning) {
            this.animate();
        }
        return this.isRunning;
    }

    reset() {
        this.particleSystem.reset();
        this.physics.reset();
    }

    updateParameter(param, value) {
        this.params[param] = value;
        
        if (param === 'particleCount') {
            this.particleSystem.setParticleCount(value);
        } else if (param === 'viscosity' || param === 'gravity' || param === 'smoothingRadius') {
            this.physics.updateParameter(param, value);
        } else if (param === 'rainIntensity') {
            this.particleSystem.setRainIntensity(value);
        }
    }

    addObstacle(type) {
        const randomPos = new THREE.Vector3(
            Utils.random(-3, 3),
            Utils.random(-3, 2),
            Utils.random(-3, 3)
        );
        
        if (type === 'sphere') {
            this.obstacleManager.addSphere(randomPos, Utils.random(0.5, 1.5));
        } else if (type === 'box') {
            this.obstacleManager.addBox(randomPos, 
                Utils.random(0.5, 2), 
                Utils.random(0.5, 2), 
                Utils.random(0.5, 2)
            );
        }
    }

    clearObstacles() {
        this.obstacleManager.clearAll();
    }
}
