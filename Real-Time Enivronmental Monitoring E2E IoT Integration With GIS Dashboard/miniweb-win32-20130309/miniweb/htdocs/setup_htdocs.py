"""
Automated Setup Script for MiniWeb htdocs
This script sets up everything automatically
"""

import os
import shutil
import sys
from pathlib import Path

# Target directory
HTDOCS_PATH = r"C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\htdocs"

def create_directories():
    """Create necessary directories"""
    print("📁 Creating directories...")
    htdocs = Path(HTDOCS_PATH)
    htdocs.mkdir(parents=True, exist_ok=True)
    
    icons_dir = htdocs / "icons"
    icons_dir.mkdir(exist_ok=True)
    
    print(f"✅ Directories ready: {htdocs}")
    return htdocs

def copy_files(source_dir, target_dir):
    """Copy files to htdocs"""
    print(f"\n📋 Copying files from {source_dir} to {target_dir}...")
    
    source = Path(source_dir)
    target = Path(target_dir)
    
    # Files to copy
    files_to_copy = [
        "index.html",
        "app.js",
        "style.css",
        "buildings.json",
        "grass.json",
        "trees.json",
        "sprinklers.json",
        "soil moisture sensors.json",
        "api_server.py",
        "mqtt_to_db.py",
        "sensor_simulator.py",
        "requirements.txt",
        "setup_database.sql",
        "start_all.bat",
        "start_miniweb.bat",
        "test_system.py",
        "setup_htdocs.py"
    ]
    
    copied = 0
    for file in files_to_copy:
        src = source / file
        dst = target / file
        if src.exists():
            shutil.copy2(src, dst)
            print(f"  ✅ {file}")
            copied += 1
        else:
            print(f"  ⚠️  {file} not found")
    
    # Copy icons folder
    icons_src = source / "icons"
    icons_dst = target / "icons"
    if icons_src.exists():
        if icons_dst.exists():
            shutil.rmtree(icons_dst)
        shutil.copytree(icons_src, icons_dst)
        print(f"  ✅ icons/ folder")
        copied += 1
    
    print(f"\n✅ Copied {copied} files/folders")
    return copied

def update_api_server(target_dir):
    """Update api_server.py for htdocs"""
    print("\n🔧 Updating api_server.py...")
    
    api_file = Path(target_dir) / "api_server.py"
    if not api_file.exists():
        print("  ⚠️  api_server.py not found")
        return
    
    content = api_file.read_text(encoding='utf-8')
    
    # Update FRONTEND_FOLDER to '.' since everything is in htdocs
    if "FRONTEND_FOLDER = 'frontend'" in content:
        content = content.replace("FRONTEND_FOLDER = 'frontend'", "FRONTEND_FOLDER = '.'")
        print("  ✅ Updated FRONTEND_FOLDER")
    
    api_file.write_text(content, encoding='utf-8')
    print("  ✅ api_server.py configured")

def update_sensor_simulator(target_dir):
    """Update sensor_simulator.py paths"""
    print("\n🔧 Updating sensor_simulator.py...")
    
    sim_file = Path(target_dir) / "sensor_simulator.py"
    if not sim_file.exists():
        print("  ⚠️  sensor_simulator.py not found")
        return
    
    content = sim_file.read_text(encoding='utf-8')
    
    # Ensure it uses the correct path
    if "with open('soil moisture sensors.json'" in content:
        print("  ✅ Path already correct")
    else:
        # Update if needed
        content = content.replace(
            "with open('../frontend/soil moisture sensors.json'",
            "with open('soil moisture sensors.json'"
        )
        sim_file.write_text(content, encoding='utf-8')
        print("  ✅ Updated sensor file path")
    
    print("  ✅ sensor_simulator.py configured")

def create_start_script(target_dir):
    """Create optimized start script for htdocs"""
    print("\n📝 Creating start script...")
    
    script_content = """@echo off
cd /d "%~dp0"
echo ========================================
echo Garden Sensor System - MiniWeb Setup
echo ========================================
echo.
echo Starting all services...
echo.

start "MQTT Bridge" cmd /k "python mqtt_to_db.py"
timeout /t 2 /nobreak >nul

start "Sensor Simulator" cmd /k "python sensor_simulator.py"
timeout /t 2 /nobreak >nul

start "API Server" cmd /k "python api_server.py"
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo All services started!
echo ========================================
echo.
echo Access your dashboard at:
echo   - Flask API: http://localhost:5000/
echo   - MiniWeb: http://localhost:8080/index.html
echo   - API Health: http://localhost:5000/api/health
echo.
echo Press any key to close...
pause >nul
"""
    
    script_file = Path(target_dir) / "START.bat"
    script_file.write_text(script_content, encoding='utf-8')
    print(f"  ✅ Created START.bat")

def create_readme(target_dir):
    """Create README for htdocs"""
    print("\n📝 Creating README...")
    
    readme_content = """# Garden Sensor Dashboard - MiniWeb Setup

## Quick Start

1. **Install Python dependencies:**
   ```
   pip install -r requirements.txt
   ```

2. **Set up PostgreSQL database:**
   - Create database: `garden_db`
   - Update password in `mqtt_to_db.py` and `api_server.py`

3. **Start services:**
   ```
   START.bat
   ```
   Or manually:
   ```
   python mqtt_to_db.py
   python sensor_simulator.py
   python api_server.py
   ```

4. **Access dashboard:**
   - Flask API: http://localhost:5000/
   - MiniWeb: http://localhost:8080/index.html
   - API Health: http://localhost:5000/api/health

## Testing

Run test script:
```
python test_system.py
```

## File Structure

All files are in this htdocs folder:
- Dashboard: index.html, app.js, style.css
- Data: *.json files
- Backend: *.py files
- Icons: icons/ folder

## Troubleshooting

- Check all services are running
- Test API: http://localhost:5000/api/health
- Check browser console (F12) for errors
- Run test_system.py for diagnostics
"""
    
    readme_file = Path(target_dir) / "README.txt"
    readme_file.write_text(readme_content, encoding='utf-8')
    print(f"  ✅ Created README.txt")

def main():
    """Main setup function"""
    print("=" * 60)
    print("🚀 Automated MiniWeb htdocs Setup")
    print("=" * 60)
    print()
    
    # Get current directory (where script is run from)
    current_dir = Path.cwd()
    print(f"📂 Source directory: {current_dir}")
    print(f"📂 Target directory: {HTDOCS_PATH}")
    print()
    
    # Create directories
    htdocs = create_directories()
    
    # Copy files
    copied = copy_files(current_dir, htdocs)
    
    if copied == 0:
        print("\n❌ No files copied! Make sure you're running from the correct directory.")
        return 1
    
    # Update configurations
    update_api_server(htdocs)
    update_sensor_simulator(htdocs)
    
    # Create helper files
    create_start_script(htdocs)
    create_readme(htdocs)
    
    print("\n" + "=" * 60)
    print("✅ Setup Complete!")
    print("=" * 60)
    print()
    print(f"📁 Files are in: {htdocs}")
    print()
    print("Next steps:")
    print("1. cd to htdocs folder")
    print("2. pip install -r requirements.txt")
    print("3. Set up PostgreSQL database")
    print("4. Run START.bat")
    print()
    print(f"Or run: cd {htdocs} && START.bat")
    print()
    
    return 0

if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

