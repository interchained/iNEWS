#!/usr/bin/env python3
"""
Master script to generate all INOP documentation PDFs
"""

import subprocess
import sys
import os

def run_script(script_name):
    """Run a Python script and handle errors"""
    print(f"\n{'='*60}")
    print(f"Running: {script_name}")
    print(f"{'='*60}\n")
    
    try:
        result = subprocess.run(
            [sys.executable, script_name],
            check=True,
            capture_output=True,
            text=True
        )
        print(result.stdout)
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Error running {script_name}:")
        print(e.stderr)
        return False

def main():
    """Generate all documentation PDFs"""
    print("\n" + "="*60)
    print("📚 INOP Documentation Generator")
    print("="*60)
    
    scripts = [
        "generate_user_guide.py",
        "generate_node_operator_guide.py",
        "generate_investor_guide.py",
        "generate_developer_guide.py"
    ]
    
    # Change to scripts directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    success_count = 0
    failed_scripts = []
    
    for script in scripts:
        if run_script(script):
            success_count += 1
        else:
            failed_scripts.append(script)
    
    # Summary
    print("\n" + "="*60)
    print("📊 Generation Summary")
    print("="*60)
    print(f"✅ Successful: {success_count}/{len(scripts)}")
    
    if failed_scripts:
        print(f"❌ Failed: {len(failed_scripts)}")
        for script in failed_scripts:
            print(f"   - {script}")
    else:
        print("🎉 All documentation generated successfully!")
    
    print("\n📂 Output location: public/docs/")
    print("="*60 + "\n")

if __name__ == "__main__":
    main()
