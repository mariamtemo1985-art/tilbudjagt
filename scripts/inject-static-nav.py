#!/usr/bin/env python3
"""Inject the one site navigation + footer into static HTML pages in /public.

The static policy pages (about, contact, privacy, cookies, terms, method) are
plain HTML served by Next from /public, so they cannot import the React
header. This script keeps them on the same navigation and footer as the rest
of the site. Run after editing them: python3 scripts/inject-static-nav.py
"""
import re, pathlib

import sys
# Round 14 (30 Dec 2026): this helper is retired. The static pages carry the
# same header markup as components/site-header.tsx (built HTML, same classes)
# and are styled only by public/css/site-static.css — never by a page-local
# <style> (check:abolished). check:visual:desktop compares the computed header
# of every static page with / at 1280 and 1920 in light and dark.
sys.exit("inject-static-nav.py is retired (round 14): edit the header in all static pages together; "
         "npm run check:visual:desktop verifies that it matches the Next.js header.")
