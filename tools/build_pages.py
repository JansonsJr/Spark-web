#!/usr/bin/env python3
"""Generate derived pages from the English sources in frontend/ (st270.html, lv/*.html, sitemap.xml).

Run after editing index, st-series, explore or about:
    python3 tools/build_pages.py      (same as: node tools/build_pages.mjs)
The generator is frontend/api/_lib/build-pages.js, shared with /admin saving, so there is one copy of the rules.
Do not edit generated files by hand.
"""
import os, subprocess, sys
sys.exit(subprocess.call(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_pages.mjs')]))
