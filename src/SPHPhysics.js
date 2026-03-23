// SPH (Smoothed Particle Hydrodynamics) Physics Engine

class SPHPhysics {
    constructor(params) {
        this.params = params;
        
        // SPH parameters
        this.h = params.smoothingRadius; // Smoothing radius
        this.restDensity = 1000; // Rest density (kg/m³) - water density
        this.gasConstant = 50; // Very low gas stiffness to prevent explosion
        this.viscosity = params.viscosity * 10; // Much higher viscosity
        this.gravity = params.gravity;
        this.boundaryDamping = 0.8; // Increased damping
        this.damping = 0.98; // Higher velocity damping for stability
        this.timeStep = 0.008; // Fixed time step for stability
        
        // Spatial hashing for optimization
        this.spatialHash = new Map();
        this.cellSize = this.h * 2; // Cell size for spatial hashing
        
        // Boundary parameters
        this.bounds = params.bounds;
    }

    update(particles, obstacles, deltaTime) {
        // Skip physics if no particles
        if (particles.length === 0) return;
        
        // Use larger time step for better performance
        const adjustedDt = Math.min(deltaTime, 0.016); // Cap at 60 FPS equivalent
        
        // Clear spatial hash
        this.spatialHash.clear();
        
        // Build spatial hash for efficient neighbor search
        this.buildSpatialHash(particles);
        
        // Compute densities and pressures
        this.computeDensityPressure(particles);
        
        // Compute forces
        this.computeForces(particles);
        
        // Integrate particles
        this.integrate(particles, adjustedDt);
        
        // Handle collisions
        this.handleBoundaryCollisions(particles);
        this.handleObstacleCollisions(particles, obstacles);
    }

    updateStep(particles, obstacles, deltaTime) {
        // Clear spatial hash
        this.spatialHash.clear();
        
        // Build spatial hash for efficient neighbor search
        this.buildSpatialHash(particles);
        
        // Compute densities and pressures
        this.computeDensityPressure(particles);
        
        // Compute forces
        this.computeForces(particles);
        
        // Integrate particles
        this.integrate(particles, deltaTime);
        
        // Handle collisions
        this.handleBoundaryCollisions(particles);
        this.handleObstacleCollisions(particles, obstacles);
    }

    buildSpatialHash(particles) {
        for (let i = 0; i < particles.length; i++) {
            const particle = particles[i];
            const hash = Utils.spatialHash(particle.position, this.cellSize);
            
            if (!this.spatialHash.has(hash)) {
                this.spatialHash.set(hash, []);
            }
            this.spatialHash.get(hash).push(i);
        }
    }

    getNeighbors(particles, index) {
        const particle = particles[index];
        const neighbors = [];
        
        const hash = Utils.spatialHash(particle.position, this.cellSize);
        const neighborCells = Utils.getNeighborCells(hash);
        
        // Limit neighbor search for performance
        let maxNeighbors = 20;
        
        for (let cellHash of neighborCells) {
            if (this.spatialHash.has(cellHash)) {
                const particleIndices = this.spatialHash.get(cellHash);
                for (let neighborIndex of particleIndices) {
                    if (neighborIndex !== index && neighbors.length < maxNeighbors) {
                        const distance = Utils.distanceSquared(particle.position, particles[neighborIndex].position);
                        if (distance < this.h * this.h) {
                            neighbors.push(neighborIndex);
                        }
                    }
                }
            }
        }
        
        return neighbors;
    }

    // Kernel functions for SPH
    poly6Kernel(r, h) {
        if (r >= h) return 0;
        const coeff = 315 / (64 * Math.PI * Math.pow(h, 9));
        return coeff * Math.pow(h * h - r * r, 3);
    }

    spikyKernelGradient(r, h) {
        if (r >= h || r === 0) return 0;
        const coeff = -45 / (Math.PI * Math.pow(h, 6));
        return coeff * Math.pow(h - r, 2);
    }

    viscosityKernelLaplacian(r, h) {
        if (r >= h) return 0;
        const coeff = 45 / (Math.PI * Math.pow(h, 6));
        return coeff * (h - r);
    }

    computeDensityPressure(particles) {
        for (let i = 0; i < particles.length; i++) {
            const particle = particles[i];
            let density = 0;
            
            const neighbors = this.getNeighbors(particles, i);
            
            // Self contribution
            density += particle.mass * this.poly6Kernel(0, this.h);
            
            // Neighbor contributions
            for (let neighborIndex of neighbors) {
                const neighbor = particles[neighborIndex];
                const r = Utils.distance(particle.position, neighbor.position);
                density += neighbor.mass * this.poly6Kernel(r, this.h);
            }
            
            particle.density = density;
            
            // Compute pressure using equation of state
            particle.pressure = this.gasConstant * (density - this.restDensity);
        }
    }

    computeForces(particles) {
        for (let i = 0; i < particles.length; i++) {
            const particle = particles[i];
            let pressureForce = new THREE.Vector3(0, 0, 0);
            let viscosityForce = new THREE.Vector3(0, 0, 0);
            
            const neighbors = this.getNeighbors(particles, i);
            
            for (let neighborIndex of neighbors) {
                const neighbor = particles[neighborIndex];
                
                // Vector from particle to neighbor
                const rVec = new THREE.Vector3().subVectors(neighbor.position, particle.position);
                const r = rVec.length();
                
                if (r > 0 && r < this.h) {
                    const rNorm = rVec.normalize();
                    
                    // Pressure force (symmetric)
                    const pressureTerm = -particle.mass * (particle.pressure + neighbor.pressure) / (2 * neighbor.density);
                    const pressureGradient = this.spikyKernelGradient(r, this.h);
                    pressureForce.addScaledVector(rNorm, pressureTerm * pressureGradient);
                    
                    // Viscosity force
                    const viscosityTerm = particle.mass * this.viscosity / neighbor.density;
                    const velocityDiff = new THREE.Vector3().subVectors(neighbor.velocity, particle.velocity);
                    const viscosityLaplacian = this.viscosityKernelLaplacian(r, this.h);
                    viscosityForce.addScaledVector(velocityDiff, viscosityTerm * viscosityLaplacian);
                }
            }
            
            // Total force = pressure + viscosity + gravity
            particle.acceleration = new THREE.Vector3(0, -this.gravity, 0);
            particle.acceleration.add(pressureForce.clone().divideScalar(particle.density));
            particle.acceleration.add(viscosityForce.clone().divideScalar(particle.density));
        }
    }

    integrate(particles, deltaTime) {
        for (let particle of particles) {
            // Update velocity
            particle.velocity.addScaledVector(particle.acceleration, deltaTime);
            
            // Apply damping for stability
            particle.velocity.multiplyScalar(this.damping);
            
            // Limit maximum velocity for stability
            const maxVelocity = 10;
            if (particle.velocity.length() > maxVelocity) {
                particle.velocity.normalize().multiplyScalar(maxVelocity);
            }
            
            // Update position
            particle.position.addScaledVector(particle.velocity, deltaTime);
        }
    }

    handleBoundaryCollisions(particles) {
        for (let particle of particles) {
            // X boundaries
            if (particle.position.x < -this.bounds.x/2 + particle.radius) {
                particle.position.x = -this.bounds.x/2 + particle.radius;
                particle.velocity.x *= -this.boundaryDamping;
            }
            if (particle.position.x > this.bounds.x/2 - particle.radius) {
                particle.position.x = this.bounds.x/2 - particle.radius;
                particle.velocity.x *= -this.boundaryDamping;
            }
            
            // Y boundaries
            if (particle.position.y < -this.bounds.y/2 + particle.radius) {
                particle.position.y = -this.bounds.y/2 + particle.radius;
                particle.velocity.y *= -this.boundaryDamping;
            }
            if (particle.position.y > this.bounds.y/2 - particle.radius) {
                particle.position.y = this.bounds.y/2 - particle.radius;
                particle.velocity.y *= -this.boundaryDamping;
            }
            
            // Z boundaries
            if (particle.position.z < -this.bounds.z/2 + particle.radius) {
                particle.position.z = -this.bounds.z/2 + particle.radius;
                particle.velocity.z *= -this.boundaryDamping;
            }
            if (particle.position.z > this.bounds.z/2 - particle.radius) {
                particle.position.z = this.bounds.z/2 - particle.radius;
                particle.velocity.z *= -this.boundaryDamping;
            }
        }
    }

    handleObstacleCollisions(particles, obstacles) {
        for (let particle of particles) {
            for (let obstacle of obstacles) {
                this.handleParticleObstacleCollision(particle, obstacle);
            }
        }
    }

    handleParticleObstacleCollision(particle, obstacle) {
        if (obstacle.type === 'sphere') {
            const distance = Utils.distance(particle.position, obstacle.position);
            const minDistance = particle.radius + obstacle.radius;
            
            if (distance < minDistance) {
                // Push particle out of sphere
                const normal = new THREE.Vector3()
                    .subVectors(particle.position, obstacle.position)
                    .normalize();
                
                particle.position.copy(obstacle.position)
                    .addScaledVector(normal, minDistance);
                
                // Reflect velocity
                const dotProduct = particle.velocity.dot(normal);
                particle.velocity.sub(normal.clone().multiplyScalar(2 * dotProduct));
                particle.velocity.multiplyScalar(this.boundaryDamping);
            }
        } else if (obstacle.type === 'box') {
            // Box collision using AABB
            const boxMin = new THREE.Vector3()
                .addVectors(obstacle.position, obstacle.min);
            const boxMax = new THREE.Vector3()
                .addVectors(obstacle.position, obstacle.max);
            
            // Find closest point on box to particle
            const closestPoint = new THREE.Vector3(
                Utils.clamp(particle.position.x, boxMin.x, boxMax.x),
                Utils.clamp(particle.position.y, boxMin.y, boxMax.y),
                Utils.clamp(particle.position.z, boxMin.z, boxMax.z)
            );
            
            const distance = Utils.distance(particle.position, closestPoint);
            
            if (distance < particle.radius) {
                // Push particle out of box
                if (distance > 0) {
                    const normal = new THREE.Vector3()
                        .subVectors(particle.position, closestPoint)
                        .normalize();
                    
                    particle.position.copy(closestPoint)
                        .addScaledVector(normal, particle.radius);
                    
                    // Reflect velocity
                    const dotProduct = particle.velocity.dot(normal);
                    particle.velocity.sub(normal.clone().multiplyScalar(2 * dotProduct));
                    particle.velocity.multiplyScalar(this.boundaryDamping);
                }
            }
        }
    }

    updateParameter(param, value) {
        switch(param) {
            case 'viscosity':
                this.viscosity = value;
                break;
            case 'gravity':
                this.gravity = value;
                break;
            case 'smoothingRadius':
                this.h = value;
                this.cellSize = this.h * 2;
                break;
        }
    }

    reset() {
        this.spatialHash.clear();
    }

    // Get physics statistics for debugging
    getStats(particles) {
        let totalDensity = 0;
        let totalPressure = 0;
        let maxVelocity = 0;
        
        for (let particle of particles) {
            totalDensity += particle.density;
            totalPressure += particle.pressure;
            maxVelocity = Math.max(maxVelocity, particle.velocity.length());
        }
        
        return {
            averageDensity: totalDensity / particles.length,
            averagePressure: totalPressure / particles.length,
            maxVelocity,
            spatialHashCells: this.spatialHash.size,
            smoothingRadius: this.h,
            viscosity: this.viscosity,
            gravity: this.gravity
        };
    }
}
