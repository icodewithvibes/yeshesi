"""Compatibility entry point for the shared browser / Node 22.18+ packer."""
import subprocess
import sys
from pathlib import Path

if __name__ == "__main__":
    command = Path(__file__).with_suffix(".cjs")
    sys.exit(subprocess.call(["node", str(command), *sys.argv[1:]]))
