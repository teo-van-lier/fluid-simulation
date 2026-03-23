// Utility functions for the fluid simulation

class Utils {
    // Clamp a value between min and max
    static clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    // Linear interpolation
    static lerp(start, end, t) {
        return start + (end - start) * t;
    }

    // Generate random number between min and max
    static random(min, max) {
        return Math.random() * (max - min) + min;
    }

    // Generate random integer between min and max (inclusive)
    static randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // Distance between two 3D points
    static distance(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    // Distance squared between two 3D points (faster, no sqrt)
    static distanceSquared(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        return dx * dx + dy * dy + dz * dz;
    }

    // Normalize a 3D vector
    static normalize(vector) {
        const length = Math.sqrt(vector.x * vector.x + vector.y * vector.y + vector.z * vector.z);
        if (length === 0) return { x: 0, y: 0, z: 0 };
        
        return {
            x: vector.x / length,
            y: vector.y / length,
            z: vector.z / length
        };
    }

    // Dot product of two 3D vectors
    static dot(a, b) {
        return a.x * b.x + a.y * b.y + a.z * b.z;
    }

    // Cross product of two 3D vectors
    static cross(a, b) {
        return {
            x: a.y * b.z - a.z * b.y,
            y: a.z * b.x - a.x * b.z,
            z: a.x * b.y - a.y * b.x
        };
    }

    // Convert Three.js Vector3 to plain object
    static vector3ToObject(vector3) {
        return {
            x: vector3.x,
            y: vector3.y,
            z: vector3.z
        };
    }

    // Convert plain object to Three.js Vector3
    static objectToVector3(obj) {
        return new THREE.Vector3(obj.x, obj.y, obj.z);
    }

    // Format number to fixed decimal places
    static formatNumber(num, decimals = 2) {
        return parseFloat(num.toFixed(decimals));
    }

    // Calculate FPS
    static calculateFPS(deltaTime) {
        return Math.round(1 / deltaTime);
    }

    // Spatial hashing for efficient neighbor finding
    static spatialHash(position, cellSize) {
        const x = Math.floor(position.x / cellSize);
        const y = Math.floor(position.y / cellSize);
        const z = Math.floor(position.z / cellSize);
        return `${x},${y},${z}`;
    }

    // Get neighboring cells for spatial hash
    static getNeighborCells(hash) {
        const [x, y, z] = hash.split(',').map(Number);
        const neighbors = [];
        
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                for (let dz = -1; dz <= 1; dz++) {
                    neighbors.push(`${x + dx},${y + dy},${z + dz}`);
                }
            }
        }
        
        return neighbors;
    }

    // Check if two spheres collide
    static sphereCollision(pos1, radius1, pos2, radius2) {
        const distSq = this.distanceSquared(pos1, pos2);
        const minDist = radius1 + radius2;
        return distSq < minDist * minDist;
    }

    // Check if point is inside sphere
    static pointInSphere(point, sphereCenter, sphereRadius) {
        return this.distanceSquared(point, sphereCenter) < sphereRadius * sphereRadius;
    }

    // Check if point is inside box
    static pointInBox(point, boxMin, boxMax) {
        return point.x >= boxMin.x && point.x <= boxMax.x &&
               point.y >= boxMin.y && point.y <= boxMax.y &&
               point.z >= boxMin.z && point.z <= boxMax.z;
    }

    // Reflect velocity off a surface
    static reflect(velocity, normal) {
        const dot = this.dot(velocity, normal);
        return {
            x: velocity.x - 2 * dot * normal.x,
            y: velocity.y - 2 * dot * normal.y,
            z: velocity.z - 2 * dot * normal.z
        };
    }

    // Damping factor for stability
    static applyDamping(velocity, damping = 0.99) {
        return {
            x: velocity.x * damping,
            y: velocity.y * damping,
            z: velocity.z * damping
        };
    }

    // Performance timer
    static createTimer() {
        const start = performance.now();
        return {
            elapsed: () => performance.now() - start,
            reset: () => { start = performance.now(); }
        };
    }

    // Debounce function for UI controls
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}
