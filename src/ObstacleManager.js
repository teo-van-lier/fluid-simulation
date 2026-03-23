// Obstacle Manager for handling static objects in the scene

class ObstacleManager {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.obstacleIdCounter = 0;
        
        // Obstacle materials
        this.sphereMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x8B4513, // Brown color
            transparent: true,
            opacity: 0.9
        });
        
        this.boxMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x696969, // Gray color
            transparent: true,
            opacity: 0.9
        });
    }

    addSphere(position, radius) {
        const geometry = new THREE.SphereGeometry(radius, 32, 16);
        const mesh = new THREE.Mesh(geometry, this.sphereMaterial.clone());
        
        mesh.position.copy(position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        const obstacle = {
            id: this.obstacleIdCounter++,
            type: 'sphere',
            position: position.clone(),
            radius: radius,
            mesh: mesh,
            material: this.sphereMaterial
        };
        
        this.obstacles.push(obstacle);
        this.scene.add(mesh);
        
        return obstacle;
    }

    addBox(position, width, height, depth) {
        const geometry = new THREE.BoxGeometry(width, height, depth);
        const mesh = new THREE.Mesh(geometry, this.boxMaterial.clone());
        
        mesh.position.copy(position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // Calculate min and max for collision detection
        const min = new THREE.Vector3(-width/2, -height/2, -depth/2);
        const max = new THREE.Vector3(width/2, height/2, depth/2);
        
        const obstacle = {
            id: this.obstacleIdCounter++,
            type: 'box',
            position: position.clone(),
            width: width,
            height: height,
            depth: depth,
            min: min,
            max: max,
            mesh: mesh,
            material: this.boxMaterial
        };
        
        this.obstacles.push(obstacle);
        this.scene.add(mesh);
        
        return obstacle;
    }

    addCylinder(position, radiusTop, radiusBottom, height) {
        const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 32);
        const mesh = new THREE.Mesh(geometry, this.boxMaterial.clone());
        
        mesh.position.copy(position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // For collision, approximate as a box
        const width = Math.max(radiusTop, radiusBottom) * 2;
        const depth = width;
        const min = new THREE.Vector3(-width/2, -height/2, -depth/2);
        const max = new THREE.Vector3(width/2, height/2, depth/2);
        
        const obstacle = {
            id: this.obstacleIdCounter++,
            type: 'cylinder',
            position: position.clone(),
            radiusTop: radiusTop,
            radiusBottom: radiusBottom,
            height: height,
            width: width,
            depth: depth,
            min: min,
            max: max,
            mesh: mesh,
            material: this.boxMaterial
        };
        
        this.obstacles.push(obstacle);
        this.scene.add(mesh);
        
        return obstacle;
    }

    removeObstacle(id) {
        const index = this.obstacles.findIndex(obs => obs.id === id);
        if (index !== -1) {
            const obstacle = this.obstacles[index];
            this.scene.remove(obstacle.mesh);
            
            // Clean up geometry and material
            obstacle.mesh.geometry.dispose();
            obstacle.mesh.material.dispose();
            
            this.obstacles.splice(index, 1);
            return true;
        }
        return false;
    }

    clearAll() {
        for (let obstacle of this.obstacles) {
            this.scene.remove(obstacle.mesh);
            obstacle.mesh.geometry.dispose();
            obstacle.mesh.material.dispose();
        }
        this.obstacles = [];
        this.obstacleIdCounter = 0;
    }

    getObstacle(id) {
        return this.obstacles.find(obs => obs.id === id);
    }

    getAllObstacles() {
        return [...this.obstacles];
    }

    // Create a random obstacle
    addRandomObstacle() {
        const types = ['sphere', 'box', 'cylinder'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        const position = new THREE.Vector3(
            Utils.random(-4, 4),
            Utils.random(-3, 2),
            Utils.random(-4, 4)
        );
        
        switch(type) {
            case 'sphere':
                return this.addSphere(position, Utils.random(0.5, 1.5));
            case 'box':
                return this.addBox(position, 
                    Utils.random(0.5, 2), 
                    Utils.random(0.5, 2), 
                    Utils.random(0.5, 2)
                );
            case 'cylinder':
                return this.addCylinder(position, 
                    Utils.random(0.3, 1), 
                    Utils.random(0.3, 1), 
                    Utils.random(0.5, 2)
                );
        }
    }

    // Create a predefined obstacle arrangement
    createObstacleArrangement(arrangement) {
        this.clearAll();
        
        switch(arrangement) {
            case 'wall':
                this.createWall();
                break;
            case 'pyramid':
                this.createPyramid();
                break;
            case 'tunnel':
                this.createTunnel();
                break;
            case 'stairs':
                this.createStairs();
                break;
            default:
                this.createDefault();
        }
    }

    createWall() {
        for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 3; j++) {
                this.addBox(
                    new THREE.Vector3(i * 2 - 4, j * 2 - 2, 0),
                    1.8, 1.8, 0.5
                );
            }
        }
    }

    createPyramid() {
        const levels = 4;
        for (let level = 0; level < levels; level++) {
            const size = levels - level;
            for (let x = 0; x < size; x++) {
                for (let z = 0; z < size; z++) {
                    this.addBox(
                        new THREE.Vector3(
                            x * 2 - size + 1,
                            level * 2 - 3,
                            z * 2 - size + 1
                        ),
                        1.8, 1.8, 1.8
                    );
                }
            }
        }
    }

    createTunnel() {
        // Create tunnel walls
        for (let i = 0; i < 10; i++) {
            const x = i * 2 - 9;
            
            // Left wall
            this.addBox(new THREE.Vector3(x, 0, -3), 1.8, 4, 0.5);
            // Right wall
            this.addBox(new THREE.Vector3(x, 0, 3), 1.8, 4, 0.5);
        }
        
        // Add some obstacles inside
        this.addSphere(new THREE.Vector3(-5, -2, 0), 1);
        this.addSphere(new THREE.Vector3(0, -2, 0), 1);
        this.addSphere(new THREE.Vector3(5, -2, 0), 1);
    }

    createStairs() {
        for (let i = 0; i < 8; i++) {
            this.addBox(
                new THREE.Vector3(i * 1.5 - 6, -4 + i * 0.5, 0),
                1.4, 0.5, 3
            );
        }
    }

    createDefault() {
        // Default arrangement with mixed obstacles
        this.addSphere(new THREE.Vector3(0, -2, 0), 1.5);
        this.addBox(new THREE.Vector3(3, -3, 0), 2, 1, 2);
        this.addSphere(new THREE.Vector3(-3, -1, 2), 1);
        this.addCylinder(new THREE.Vector3(0, -1, -3), 0.8, 0.8, 2);
    }

    // Update obstacle materials (for visual effects)
    updateObstacleMaterial(id, color, opacity = 0.9) {
        const obstacle = this.getObstacle(id);
        if (obstacle) {
            obstacle.mesh.material.color.setHex(color);
            obstacle.mesh.material.opacity = opacity;
            obstacle.mesh.material.needsUpdate = true;
        }
    }

    // Highlight obstacle on hover
    highlightObstacle(id) {
        this.updateObstacleMaterial(id, 0xFF6B6B, 1.0);
    }

    unhighlightObstacle(id) {
        const obstacle = this.getObstacle(id);
        if (obstacle) {
            const defaultColor = obstacle.type === 'sphere' ? 0x8B4513 : 0x696969;
            this.updateObstacleMaterial(id, defaultColor, 0.9);
        }
    }

    // Get obstacle statistics
    getStats() {
        const stats = {
            total: this.obstacles.length,
            spheres: 0,
            boxes: 0,
            cylinders: 0
        };
        
        for (let obstacle of this.obstacles) {
            switch(obstacle.type) {
                case 'sphere':
                    stats.spheres++;
                    break;
                case 'box':
                    stats.boxes++;
                    break;
                case 'cylinder':
                    stats.cylinders++;
                    break;
            }
        }
        
        return stats;
    }

    // Export obstacle configuration
    exportConfiguration() {
        return this.obstacles.map(obs => ({
            type: obs.type,
            position: obs.position,
            ...(obs.type === 'sphere' && { radius: obs.radius }),
            ...(obs.type === 'box' && { width: obs.width, height: obs.height, depth: obs.depth }),
            ...(obs.type === 'cylinder' && { radiusTop: obs.radiusTop, radiusBottom: obs.radiusBottom, height: obs.height })
        }));
    }

    // Import obstacle configuration
    importConfiguration(config) {
        this.clearAll();
        
        for (let obsConfig of config) {
            switch(obsConfig.type) {
                case 'sphere':
                    this.addSphere(obsConfig.position, obsConfig.radius);
                    break;
                case 'box':
                    this.addBox(obsConfig.position, obsConfig.width, obsConfig.height, obsConfig.depth);
                    break;
                case 'cylinder':
                    this.addCylinder(obsConfig.position, obsConfig.radiusTop, obsConfig.radiusBottom, obsConfig.height);
                    break;
            }
        }
    }
}
