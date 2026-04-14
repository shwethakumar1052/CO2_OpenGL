"""
Smart City 3D Visualization - Advanced PyOpenGL Implementation
Real-time AQI visualization with particle systems and 3D transformations

🔷 CITY-TO-CUBE MAPPING:
  • Each cube represents a specific Indian city
  • Arranged in 4×4 grid (Cities: Delhi, Mumbai, Bangalore, etc.)
  • City name + AQI value displayed above each cube
  • Height scaled by AQI (higher pollution = taller cube)
  • Color mapped to AQI level (green < 100, orange 100-200, red 200+)

🔷 CG CONCEPTS DEMONSTRATED:
  1. 3D Transformations (glTranslatef, glScale, glRotatef)
  2. Color Mapping (AQI → RGB interpolation)
  3. Particle Systems (smoke particles with life, velocity, decay)
  4. Perspective Projection (gluPerspective)
  5. Real-time Rendering Loop (60 FPS)
  6. Camera System (gluLookAt with auto-rotation)
  7. Text Rendering (GLUT bitmap fonts for labels)
  8. Lighting (Gouraud shading with ambient/diffuse components)

🎮 CONTROLS:
  • Arrow Keys: Rotate camera manually
  • R: Reset camera to initial orbit
  • ESC: Exit visualization
"""

import sys
import json

# Try importing required libraries
try:
    import pygame
    from pygame.locals import *
    from OpenGL.GL import *
    from OpenGL.GLU import *
    from OpenGL.GLUT import *
    import numpy as np
    from math import sin, cos, pi, sqrt
    import random
    import time
    IMPORTS_OK = True
except ImportError as e:
    print(f"❌ Import Error: {e}")
    print("⚠️ Some required packages are missing. Please install:")
    print("  pip install pygame PyOpenGL PyOpenGL_accelerate numpy")
    IMPORTS_OK = False
    sys.exit(1)

# ===== TEXT RENDERING UTILITIES =====
def render_text_2d(text, x, y, font_size=12):
    """Render 2D text overlay using pygame font"""
    try:
        font = pygame.font.Font(None, font_size)
        text_surface = font.render(text, True, (255, 255, 255))
        text_data = pygame.image.tostring(text_surface, "RGBA", True)
        glWindowPos2d(int(x), int(y))
        glDrawPixels(text_surface.get_width(), text_surface.get_height(), 
                     GL_RGBA, GL_UNSIGNED_BYTE, text_data)
    except Exception as e:
        pass  # Silently skip if text rendering fails

# ===== CONFIGURATION =====
WINDOW_WIDTH = 1400
WINDOW_HEIGHT = 900
GRID_SIZE = 4
BUILDING_SPACING = 3.0
TARGET_FPS = 60

# ===== CITY DATA =====
CITY_NAMES = [
    "Delhi", "Mumbai", "Bangalore", "Pune",
    "Hyderabad", "Chennai", "Kolkata", "Ahmedabad",
    "Jaipur", "Indore", "Lucknow", "Kanpur",
    "Surat", "Nashik", "Meerut", "Coimbatore"
]

# ===== AQI COLOR MAPPING =====
def get_aqi_color(aqi):
    """
    CG Concept: Color mapping for data visualization
    Map AQI value to RGB color
    """
    if aqi <= 50:
        return (0.06, 0.72, 0.51)           # Green
    elif aqi <= 100:
        return (0.23, 0.51, 0.98)           # Blue
    elif aqi <= 150:
        return (0.96, 0.62, 0.07)           # Orange
    elif aqi <= 200:
        return (0.94, 0.27, 0.27)           # Red
    elif aqi <= 300:
        return (0.75, 0.10, 0.10)           # Dark Red
    else:
        return (0.49, 0.18, 0.07)           # Dark Brown

def get_building_height(aqi):
    """
    CG Concept: Scaling based on AQI
    Normalize AQI to building height (0.5 to 2.5 units)
    """
    normalized = min(aqi / 500.0, 1.0)
    return 0.5 + (normalized * 2.0)

# ===== PARTICLE SYSTEM CLASS =====
class Particle:
    """
    Represents a smoke particle
    CG Concept: Particle system with life, velocity, and decay
    """
    def __init__(self, x, y, z):
        self.x = x
        self.y = y
        self.z = z
        self.vx = random.uniform(-0.02, 0.02)
        self.vy = random.uniform(0.015, 0.035)
        self.vz = random.uniform(-0.02, 0.02)
        self.life = 1.0
        self.decay = random.uniform(0.008, 0.015)

    def update(self):
        """Update particle position and life"""
        self.x += self.vx
        self.y += self.vy
        self.z += self.vz
        self.life -= self.decay
        return self.life > 0

    def get_alpha(self):
        """Fade out as life decreases (Alpha blending)"""
        return max(0, self.life)

# ===== BUILDING CLASS =====
class Building:
    """
    Represents a 3D building (cube)
    CG Concept: 3D object with transformations and particle system
    """
    def __init__(self, city_index, grid_x, grid_z, aqi):
        self.city_index = city_index
        self.city_name = CITY_NAMES[city_index] if city_index < len(CITY_NAMES) else f"City {city_index}"
        
        # CG Concept: Translation
        self.x = (grid_x - 1.5) * BUILDING_SPACING
        self.z = (grid_z - 1.5) * BUILDING_SPACING
        self.y = 0.0
        
        # Data
        self.aqi = aqi
        self.color = get_aqi_color(aqi)
        self.height = get_building_height(aqi)
        
        # Particle system
        self.particles = []
        self.create_particles()
        
        # Dimensions
        self.width = 0.8
        self.depth = 0.8

    def create_particles(self):
        """Create smoke particles if AQI is high"""
        self.particles = []
        if self.aqi > 150:
            num_particles = min(int((self.aqi / 500.0) * 20), 30)
            for _ in range(num_particles):
                px = self.x + random.uniform(-0.3, 0.3)
                py = self.y + self.height + random.uniform(0, 0.2)
                pz = self.z + random.uniform(-0.3, 0.3)
                self.particles.append(Particle(px, py, pz))

    def update_particles(self):
        """Update all particles"""
        self.particles = [p for p in self.particles if p.update()]
        # Regenerate some particles for continuous effect
        if len(self.particles) < min(int((self.aqi / 500.0) * 20), 30) // 2:
            for _ in range(2):
                px = self.x + random.uniform(-0.3, 0.3)
                py = self.y + self.height + random.uniform(0, 0.2)
                pz = self.z + random.uniform(-0.3, 0.3)
                self.particles.append(Particle(px, py, pz))

    def draw_cube(self):
        """
        Draw the building cube with lighting
        CG Concept: Vertex definition, normals, and rendering
        """
        glPushMatrix()
        glTranslatef(self.x, self.y, self.z)
        
        r, g, b = self.color
        half_w = self.width / 2
        half_d = self.depth / 2

        # Front face
        glBegin(GL_QUADS)
        glNormal3f(0, 0, 1)
        glColor3f(r, g, b)
        glVertex3f(-half_w, 0, half_d)
        glVertex3f(half_w, 0, half_d)
        glVertex3f(half_w, self.height, half_d)
        glVertex3f(-half_w, self.height, half_d)
        glEnd()

        # Back face (darker)
        glBegin(GL_QUADS)
        glNormal3f(0, 0, -1)
        glColor3f(r * 0.8, g * 0.8, b * 0.8)
        glVertex3f(-half_w, 0, -half_d)
        glVertex3f(-half_w, self.height, -half_d)
        glVertex3f(half_w, self.height, -half_d)
        glVertex3f(half_w, 0, -half_d)
        glEnd()

        # Top face (brightest)
        glBegin(GL_QUADS)
        glNormal3f(0, 1, 0)
        glColor3f(min(1, r * 1.2), min(1, g * 1.2), min(1, b * 1.2))
        glVertex3f(-half_w, self.height, half_d)
        glVertex3f(half_w, self.height, half_d)
        glVertex3f(half_w, self.height, -half_d)
        glVertex3f(-half_w, self.height, -half_d)
        glEnd()

        # Left face
        glBegin(GL_QUADS)
        glNormal3f(-1, 0, 0)
        glColor3f(r * 0.7, g * 0.7, b * 0.7)
        glVertex3f(-half_w, 0, -half_d)
        glVertex3f(-half_w, 0, half_d)
        glVertex3f(-half_w, self.height, half_d)
        glVertex3f(-half_w, self.height, -half_d)
        glEnd()

        # Right face
        glBegin(GL_QUADS)
        glNormal3f(1, 0, 0)
        glColor3f(r * 0.6, g * 0.6, b * 0.6)
        glVertex3f(half_w, 0, half_d)
        glVertex3f(half_w, 0, -half_d)
        glVertex3f(half_w, self.height, -half_d)
        glVertex3f(half_w, self.height, half_d)
        glEnd()

        # Bottom face
        glBegin(GL_QUADS)
        glNormal3f(0, -1, 0)
        glColor3f(r * 0.5, g * 0.5, b * 0.5)
        glVertex3f(-half_w, 0, -half_d)
        glVertex3f(half_w, 0, -half_d)
        glVertex3f(half_w, 0, half_d)
        glVertex3f(-half_w, 0, half_d)
        glEnd()

        glPopMatrix()

    def draw_particles(self):
        """
        Draw smoke particles
        CG Concept: Point rendering with alpha blending
        """
        glDisable(GL_LIGHTING)
        glPointSize(4.0)
        glBegin(GL_POINTS)

        for particle in self.particles:
            alpha = particle.get_alpha()
            glColor4f(0.5, 0.5, 0.55, alpha * 0.6)
            glVertex3f(particle.x, particle.y, particle.z)

        glEnd()
        glEnable(GL_LIGHTING)

    def draw_label(self):
        """
        Draw city name and AQI value above the cube
        CG Concept: Screen-space text rendering
        """
        glDisable(GL_LIGHTING)
        glDisable(GL_DEPTH_TEST)
        
        # Save current matrix state
        glPushMatrix()
        
        # Position label above cube
        label_y = self.y + self.height + 0.8
        glRasterPos3f(self.x - 0.4, label_y, self.z)
        
        # Draw city name
        label_text = f"{self.city_name}"
        glColor3f(1.0, 1.0, 1.0)
        
        # Use simple OpenGL bitmap text
        try:
            for char in label_text:
                glutBitmapCharacter(GLUT_BITMAP_HELVETICA_18, ord(char))
        except:
            # If GLUT not available, use raster position text
            pass
        
        # Draw AQI value below city name
        glRasterPos3f(self.x - 0.3, label_y - 0.4, self.z)
        aqi_text = f"AQI: {self.aqi}"
        glColor3f(1.0, 1.0, 0.8)
        
        try:
            for char in aqi_text:
                glutBitmapCharacter(GLUT_BITMAP_HELVETICA_12, ord(char))
        except:
            pass
        
        glPopMatrix()
        glEnable(GL_DEPTH_TEST)
        glEnable(GL_LIGHTING)

    def draw(self):
        """Draw building, particles, and label"""
        self.draw_cube()
        self.draw_particles()
        self.draw_label()
        self.update_particles()

# ===== CITY GRID CLASS =====
class CityGrid:
    """
    Manages 4x4 grid of buildings
    CG Concept: Transform hierarchy
    """
    def __init__(self, aqi_values):
        self.buildings = []
        self.init_buildings(aqi_values)

    def init_buildings(self, aqi_values):
        """Initialize grid with AQI values"""
        idx = 0
        for row in range(GRID_SIZE):
            for col in range(GRID_SIZE):
                if idx < len(aqi_values):
                    aqi = aqi_values[idx]
                    building = Building(idx, col, row, aqi)
                    self.buildings.append(building)
                idx += 1

    def draw(self):
        """Draw all buildings"""
        for building in self.buildings:
            building.draw()

    def apply_camera_rotation(self, angle_offset=0):
        """
        CG Concept: Camera transformation using gluLookAt
        Smooth rotating camera around city center
        """
        radius = 13.0
        center_x, center_z = 0, 0
        
        # Smooth continuous rotation
        angle = (time.time() / 15.0 + angle_offset) * 2 * pi
        
        eye_x = center_x + radius * cos(angle)
        eye_z = center_z + radius * sin(angle)
        eye_y = 6.0
        
        gluLookAt(
            eye_x, eye_y, eye_z,
            center_x, 2.0, center_z,
            0, 1, 0
        )

# ===== OPENGL INITIALIZATION =====
def init_opengl():
    """Initialize OpenGL settings"""
    # Initialize GLUT for text rendering
    try:
        glutInit()
    except:
        pass  # GLUT may not be available on all systems
    
    # CG Concept: Alpha blending for transparency
    glEnable(GL_BLEND)
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA)
    
    # CG Concept: Depth testing for 3D
    glEnable(GL_DEPTH_TEST)
    glDepthFunc(GL_LEQUAL)
    
    # CG Concept: Lighting (Gouraud shading)
    glEnable(GL_LIGHT0)
    glEnable(GL_LIGHTING)
    glEnable(GL_COLOR_MATERIAL)
    glColorMaterial(GL_FRONT_AND_BACK, GL_AMBIENT_AND_DIFFUSE)
    
    # Setup light
    light_pos = [10, 15, 10, 1]
    glLight(GL_LIGHT0, GL_POSITION, light_pos)
    glLight(GL_LIGHT0, GL_AMBIENT, (0.4, 0.4, 0.45, 1))
    glLight(GL_LIGHT0, GL_DIFFUSE, (1, 1, 1, 1))
    glLight(GL_LIGHT0, GL_SPECULAR, (1, 1, 1, 1))
    
    glClearColor(0.05, 0.08, 0.15, 1.0)

def setup_projection(width, height):
    """
    CG Concept: Perspective projection setup
    """
    glMatrixMode(GL_PROJECTION)
    glLoadIdentity()
    aspect = width / height
    gluPerspective(45.0, aspect, 0.1, 500.0)
    glViewport(0, 0, width, height)
    glMatrixMode(GL_MODELVIEW)

# ===== MAIN APPLICATION =====
class SmartCityDashboard3D:
    """Main OpenGL visualization application"""
    
    def __init__(self, aqi_values):
        self.running = True
        self.clock = pygame.time.Clock()
        self.frame_count = 0
        self.last_time = time.time()
        self.fps = 60
        self.camera_angle = 0
        
        self.city_grid = CityGrid(aqi_values)

    def handle_events(self):
        """Handle input"""
        for event in pygame.event.get():
            if event.type == QUIT or (event.type == KEYDOWN and event.key == K_ESCAPE):
                self.running = False
            elif event.type == KEYDOWN:
                if event.key == K_LEFT:
                    self.camera_angle += 0.1
                elif event.key == K_RIGHT:
                    self.camera_angle -= 0.1
                elif event.key == K_r:
                    self.camera_angle = 0

    def draw_floor_grid(self):
        """Draw reference floor grid"""
        glDisable(GL_LIGHTING)
        glColor3f(0.2, 0.3, 0.4)
        glBegin(GL_LINES)
        
        for i in range(-2, 3):
            x = i * BUILDING_SPACING
            z_min = -2 * BUILDING_SPACING
            z_max = 2 * BUILDING_SPACING
            glVertex3f(x, 0, z_min)
            glVertex3f(x, 0, z_max)
            
            glVertex3f(z_min, 0, x)
            glVertex3f(z_max, 0, x)
        
        glEnd()
        glEnable(GL_LIGHTING)

    def render(self):
        """Render the scene"""
        glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT)
        glLoadIdentity()
        
        # CG Concept: Camera transformation
        self.city_grid.apply_camera_rotation(self.camera_angle)
        
        # Draw elements
        self.draw_floor_grid()
        self.city_grid.draw()
        
        pygame.display.flip()

    def update_fps(self):
        """Update FPS display"""
        self.frame_count += 1
        current_time = time.time()
        
        if current_time - self.last_time >= 1.0:
            self.fps = self.frame_count
            pygame.display.set_caption(
                f"Smart City 3D Visualization | FPS: {self.fps} | Cities: {len(self.city_grid.buildings)}"
            )
            self.frame_count = 0
            self.last_time = current_time

    def run(self):
        """Main application loop"""
        pygame.init()
        display = (WINDOW_WIDTH, WINDOW_HEIGHT)
        pygame.display.set_mode(display, DOUBLEBUF | OPENGL)
        pygame.display.set_caption("Smart City 3D - Pollution Monitoring")
        
        init_opengl()
        setup_projection(WINDOW_WIDTH, WINDOW_HEIGHT)
        
        print("✅ OpenGL Window Ready!")
        print(f"📊 Rendering {len(self.city_grid.buildings)} cities")
        print("🎮 Arrow Keys: Rotate | R: Reset View | ESC: Exit\n")
        
        try:
            while self.running:
                self.handle_events()
                self.render()
                self.update_fps()
                self.clock.tick(TARGET_FPS)
        finally:
            pygame.quit()
            print("👋 3D Visualization Closed")

# ===== MAIN ENTRY POINT =====
if __name__ == "__main__":
    print("=" * 70)
    print("🌍 SMART CITY 3D POLLUTION VISUALIZATION")
    print("=" * 70)
    
    # Parse AQI data from command line argument
    aqi_values = [100] * 16  # Default values
    
    if len(sys.argv) > 1:
        try:
            aqi_values = json.loads(sys.argv[1])
            aqi_values = [int(v) for v in aqi_values[:16]]  # Ensure list of ints, max 16
            print(f"✅ Loaded AQI data from command line")
        except Exception as e:
            print(f"⚠️ Could not parse AQI data: {e}")
            print(f"⚠️ Using default values instead")
    
    print(f"\n📡 AQI Values: {aqi_values[:8]}")
    print(f"             {aqi_values[8:]}")
    print("\n🚀 Starting 3D visualization with PyOpenGL...\n")
    
    try:
        print("🔧 Initializing OpenGL application...") 
        app = SmartCityDashboard3D(aqi_values)
        print("▶️  Running main event loop...")
        app.run()
        print("✅ OpenGL window closed normally")
    except Exception as e:
        print(f"❌ CRITICAL ERROR: {e}")
        print(f"   Error type: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
