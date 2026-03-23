// Particle system for managing water particles
 
class ParticleSystem {
    constructor(scene, params) {
        this.scene = scene;
        this.params = params;
 
        this.particles = [];
        this.particleMesh = null;
        this.particleGeometry = null;
        this.particleMaterial = null;
 
        this.rainIntensity = params.rainIntensity;
        this.rainTimer = 0;
        this.rainInterval = 0.1; // seconds between rain drops
 
        this.maxParticles = params.particleCount;
        this.particleRadius = 0.1;
 
        this.init();
    }
 
    init() {
        this.createParticleGeometry();
        this.createParticleMaterial();
        this.createParticleMesh();
    }
 
    createParticleGeometry() {
        this.particleGeometry = new THREE.BufferGeometry();
        this.updateParticleGeometry();
    }
 
    createParticleMaterial() {
        this.particleMaterial = new THREE.PointsMaterial({
            color: 0x4FC3F7, // Light blue
            size: this.particleRadius * 2,
            transparent: true,
            opacity: 0.8,
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
    }
 
    createParticleMesh() {
        this.particleMesh = new THREE.Points(this.particleGeometry, this.particleMaterial);
        this.particleMesh.castShadow = true;
        this.particleMesh.receiveShadow = true;
        this.scene.add(this.particleMesh);
    }
 
    createParticles(count) {
        this.particles = [];
        
        for (let i = 0; i < count; i++) {
            const particle = this.createFlowParticle();
            this.particles.push(particle);
        }
        
        this.updateParticleGeometry();
    }
 
    createFlowParticle() {
        // Calculate the exact top position of the tilted channel
        const channelLength = 12;
        const tiltAngle = Math.PI / 8; // 22.5 degree tilt
        const channelCenterY = -2;
        
        // Top of channel (right end when tilted - highest point)
        const topX = channelLength/2 * Math.cos(tiltAngle);
        const topY = channelCenterY + channelLength/2 * Math.sin(tiltAngle);
        
        const spread = 0.15; // Very tight spread
        
        const particle = {
            position: new THREE.Vector3(
                topX + Utils.random(-spread, spread),
                topY + Utils.random(-0.05, 0.05), // Very tight Y spread
                Utils.random(-spread/3, spread/3) // Centered in Z
            ),
            velocity: new THREE.Vector3(
                Utils.random(-0.01, 0.01), // Almost zero X velocity
                Utils.random(-0.01, 0.01), // Almost zero Y velocity
                Utils.random(-0.01, 0.01) // Almost zero Z velocity
            ),
            acceleration: new THREE.Vector3(0, 0, 0),
            density: 0,
            pressure: 0,
            mass: 1.0,
            radius: this.particleRadius,
            color: new THREE.Color()
        };
        
        // Set initial color based on velocity
        this.updateParticleColor(particle);
        
        return particle;
    }
 
    createParticle() {
        // Create particles in a cloud formation above the obstacles
        const particle = {
            position: new THREE.Vector3(
                Utils.random(-3, 3),
                Utils.random(2, 8),
                Utils.random(-3, 3)
            ),
            velocity: new THREE.Vector3(
                Utils.random(-0.5, 0.5),
                Utils.random(-2, 0),
                Utils.random(-0.5, 0.5)
            ),
            acceleration: new THREE.Vector3(0, 0, 0),
            density: 0,
            pressure: 0,
            mass: 1.0,
            radius: this.particleRadius,
            color: new THREE.Color()
        };
 
        // Set initial color based on velocity
        this.updateParticleColor(particle);
 
        return particle;
    }
 
    updateParticleGeometry() {
        const positions = new Float32Array(this.particles.length * 3);
        const colors = new Float32Array(this.particles.length * 3);
 
        for (let i = 0; i < this.particles.length; i++) {
            const particle = this.particles[i];
            positions[i * 3] = particle.position.x;
            positions[i * 3 + 1] = particle.position.y;
            positions[i * 3 + 2] = particle.position.z;
 
            colors[i * 3] = particle.color.r;
            colors[i * 3 + 1] = particle.color.g;
            colors[i * 3 + 2] = particle.color.b;
        }
 
        this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.particleGeometry.attributes.position.needsUpdate = true;
        this.particleGeometry.attributes.color.needsUpdate = true;
    }
 
    updateParticleColor(particle) {
        // Color based on velocity magnitude
        const speed = particle.velocity.length();
        const normalizedSpeed = Utils.clamp(speed / 5, 0, 1);
 
        // Interpolate between light blue and white based on speed
        const lightBlue = new THREE.Color(0x4FC3F7);
        const white = new THREE.Color(0xFFFFFF);
        
        particle.color.copy(lightBlue).lerp(white, normalizedSpeed * 0.5);
    }
 
    update() {
        // Update particle colors based on velocity
        for (let particle of this.particles) {
            this.updateParticleColor(particle);
        }
 
        // Update GPU buffers
        this.updateParticleGeometry();
 
        // Handle continuous flow generation
        this.handleFlowGeneration();
        
        // Clean up particles that have exited the channel
        this.cleanupExitedParticles();
    }

    handleFlowGeneration() {
        // Reduce flow rate to prevent particle overlap
        const flowRate = 0.3; // Much slower spawn rate
        
        // Only add particles if we have room and enough time has passed
        if (this.particles.length < this.maxParticles && Math.random() < flowRate) {
            const flowParticle = this.createFlowParticle();
            this.particles.push(flowParticle);
        }
    }

    cleanupExitedParticles() {
        // Remove particles that have flowed past the channel exit
        const exitX = 6; // Channel exit position
        const cleanedParticles = [];
        
        for (let particle of this.particles) {
            // Keep particles that haven't exited yet
            if (particle.position.x < exitX && particle.position.y > -10) {
                cleanedParticles.push(particle);
            }
        }
        
        this.particles = cleanedParticles;
    }
 
    handleRain() {
        if (this.rainIntensity <= 0) return;
 
        this.rainTimer += 1/60; // Assuming 60 FPS
 
        if (this.rainTimer >= this.rainInterval) {
            this.rainTimer = 0;
 
            // Add new rain particles
            const particlesToAdd = Math.min(this.rainIntensity, this.maxParticles - this.particles.length);
 
            for (let i = 0; i < particlesToAdd; i++) {
                if (this.particles.length >= this.maxParticles) {
                    // Remove oldest particle if we're at max
                    this.particles.shift();
                }
 
                const rainParticle = this.createRainParticle();
                this.particles.push(rainParticle);
            }
        }
    }
 
    createRainParticle() {
        // Create particle falling from above
        const particle = {
            position: new THREE.Vector3(
                Utils.random(-4, 4),
                Utils.random(8, 10),
                Utils.random(-4, 4)
            ),
            velocity: new THREE.Vector3(
                Utils.random(-0.2, 0.2),
                Utils.random(-3, -1),
                Utils.random(-0.2, 0.2)
            ),
            acceleration: new THREE.Vector3(0, 0, 0),
            density: 0,
            pressure: 0,
            mass: 1.0,
            radius: this.particleRadius,
            color: new THREE.Color()
        };
 
        this.updateParticleColor(particle);
        return particle;
    }
 
    setParticleCount(count) {
        this.maxParticles = count;
 
        if (this.particles.length > count) {
            // Remove excess particles
            this.particles = this.particles.slice(0, count);
        } else if (this.particles.length < count) {
            // Add particles to reach target count
            const particlesToAdd = count - this.particles.length;
            for (let i = 0; i < particlesToAdd; i++) {
                const particle = this.createParticle();
                this.particles.push(particle);
            }
        }
 
        this.updateParticleGeometry();
    }
 
    setRainIntensity(intensity) {
        this.rainIntensity = intensity;
    }
 
    reset() {
        // Clear existing particles
        this.particles = [];
 
        // Create new initial particles
        this.createParticles(this.maxParticles);
    }
 
    removeParticle(index) {
        if (index >= 0 && index < this.particles.length) {
            this.particles.splice(index, 1);
            this.updateParticleGeometry();
        }
    }
 
    // Remove particles that are too far from the scene or stuck
    cleanupParticles() {
        const maxDistance = 20;
        const cleanedParticles = [];
 
        for (let particle of this.particles) {
            const distance = particle.position.length();
 
            // Keep particles within reasonable bounds
            if (distance < maxDistance && particle.position.y > -10) {
                cleanedParticles.push(particle);
            }
        }
 
        this.particles = cleanedParticles;
        this.updateParticleGeometry();
    }
 
    // Get particle at specific position (for debugging)
    getParticleInfo(index) {
        if (index >= 0 && index < this.particles.length) {
            const particle = this.particles[index];
            return {
                position: particle.position.clone(),
                velocity: particle.velocity.clone(),
                density: particle.density,
                pressure: particle.pressure
            };
        }
        return null;
    }
 
    // Get statistics about the particle system
    getStats() {
        let totalVelocity = 0;
        let maxHeight = -Infinity;
        let minHeight = Infinity;
 
        for (let particle of this.particles) {
            totalVelocity += particle.velocity.length();
            maxHeight = Math.max(maxHeight, particle.position.y);
            minHeight = Math.min(minHeight, particle.position.y);
        }
 
        return {
            count: this.particles.length,
            averageVelocity: totalVelocity / this.particles.length,
            maxHeight,
            minHeight,
            maxParticles: this.maxParticles
        };
    }
}