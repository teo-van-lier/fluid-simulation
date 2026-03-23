# 3D Water Fluid Simulation

A real-time 3D water fluid simulation built with Three.js and SPH (Smoothed Particle Hydrodynamics) physics. This interactive web application simulates water particles flowing around obstacles with realistic fluid behavior.

## Features

- **Real-time SPH Physics**: Accurate water simulation using Smoothed Particle Hydrodynamics
- **Interactive 3D Scene**: Full camera controls with orbit navigation
- **Dynamic Obstacles**: Add/remove spheres, boxes, and cylinders
- **Rain Simulation**: Continuous particle generation from above
- **Adjustable Parameters**: Real-time control over viscosity, gravity, particle count, and more
- **Performance Optimized**: Spatial hashing and efficient GPU rendering
- **Preset Configurations**: Quick settings for water, honey, gas, and heavy rain

## Getting Started

### Prerequisites
- Modern web browser with WebGL support
- Local HTTP server (for development)

### Running the Simulation

1. **Start a local server:**
   ```bash
   # Using Node.js (recommended)
   npx serve .
   
   # Or using Python (if available)
   python -m http.server 8000
   
   # Or any other static file server
   ```

2. **Open in browser:**
   Navigate to `http://localhost:8000` (or appropriate port)

## Controls

### Mouse Controls
- **Left Click + Drag**: Rotate camera
- **Right Click + Drag**: Pan camera  
- **Scroll**: Zoom in/out
- **Shift + Click**: Place sphere obstacle at mouse position

### Keyboard Shortcuts
- **Space**: Play/Pause simulation
- **R**: Reset simulation
- **S**: Add sphere obstacle
- **B**: Add box obstacle
- **C**: Clear all obstacles
- **1-4**: Load obstacle arrangements (Wall, Pyramid, Tunnel, Stairs)
- **0**: Default arrangement

### UI Controls
- **Particle Count**: Number of fluid particles (500-5000)
- **Viscosity**: Fluid thickness (0.001-0.1)
- **Gravity**: Downward force (1-20)
- **Rain Intensity**: New particles per second (0-20)
- **Smoothing Radius**: Particle interaction radius (0.1-1.0)

### Presets
- **Water**: Standard water simulation
- **Honey**: Thick, viscous fluid
- **Gas**: Light, fast-moving particles
- **Heavy Rain**: Intense rainfall simulation

## Technical Details

### Physics Engine
The simulation uses SPH (Smoothed Particle Hydrodynamics) with:
- **Poly6 Kernel**: Density calculation
- **Spiky Kernel**: Pressure forces
- **Viscosity Kernel**: Viscosity forces
- **Spatial Hashing**: O(n) neighbor search optimization
- **Euler Integration**: Position and velocity updates

### Performance Features
- **Spatial Hashing**: Efficient neighbor finding
- **Buffer Geometry**: GPU-optimized particle rendering
- **Fixed Time Step**: Stable physics simulation
- **Adaptive Particle Management**: Automatic cleanup of distant particles

### Architecture
```
FluidSimulation.js     - Main orchestrator
├── SPHPhysics.js     - Physics engine
├── ParticleSystem.js - Particle management
├── ObstacleManager.js - Static obstacles
├── UIController.js   - User interface
└── utils.js         - Helper functions
```

## Customization

### Adding New Obstacle Types
Extend `ObstacleManager.js` with new geometry types and collision detection.

### Modifying Physics Parameters
Adjust SPH constants in `SPHPhysics.js` for different fluid behaviors.

### Visual Customization
Modify materials and colors in `ParticleSystem.js` and `ObstacleManager.js`.

## Performance Tips

1. **Lower particle count** for better performance on older hardware
2. **Reduce smoothing radius** for faster neighbor searches
3. **Disable rain** when not needed
4. **Use fewer obstacles** for complex scenes

## Browser Compatibility

- **Chrome/Edge**: Full support
- **Firefox**: Full support  
- **Safari**: Full support
- **Mobile**: Not optimized (desktop only)

## Learning Objectives

This project demonstrates:
- **Web Development**: Three.js, WebGL, modern JavaScript
- **Physics Simulation**: SPH algorithms, numerical integration
- **Performance Optimization**: Spatial hashing, GPU rendering
- **Interactive Systems**: Real-time user controls, 3D navigation

## Troubleshooting

### Common Issues

1. **Blank screen**: Check WebGL support and browser console
2. **Poor performance**: Reduce particle count or smoothing radius
3. **No collision**: Ensure obstacles are properly positioned

### Debug Information
Open browser console (F12) to see:
- FPS counter updates
- Particle and obstacle counts
- Physics statistics

## License

This project is for educational purposes. Feel free to modify and learn from the code.

## Contributing

Experiment with different parameters, add new features, or optimize performance. The modular structure makes it easy to extend functionality.

---

**Enjoy experimenting with fluid dynamics!** 🌊
