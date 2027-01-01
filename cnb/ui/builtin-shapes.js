/**
 * builtin-shapes.js — the built-in notehead shapes (session 27)
 *
 * A small set, so a new user can design without importing anything
 * (design docs/planning/notehead-first-editor-design.md §2): the default
 * oval (crotchet-minim, as CNBConfig.createDefault has it) and the three
 * shapes of the repository's fixtures, ellipse-45deg
 * (cnb/fixtures/oval-4-369-config.json) and kite-up and kite-down
 * (cnb/fixtures/kite-4-369-config.json). Each carries its SVG and LilyPond
 * data, as an imported shape does; cnb/tests/cnb-builtin-shapes-tests.js
 * pins each one equal to its source. Since session 64 the key signature has
 * one of its own, the parallelogram, reached by name but not offered among
 * the noteheads (NAMES), and since session 75 the conventional noteheads
 * are reached so too (CONVENTIONAL_SHAPES).
 *
 * Since session 84 there are ten ovals (OVALS), which the notehead panel
 * offers under More ovals rather than among NAMES: one oval (axes
 * 1.42 : 1) turned 20, 25, 30, 45 and 60 degrees and drawn 4 semitones
 * tall, each with its stems through the middle and with its stems on its
 * sides (placed for 3 semitones a staff space), the SVGs of
 * cnb/assets/shapes/ovals/, written by build-ovals.mjs there. The 45° one
 * with stems through the middle is ellipse-45deg-1p42, beside ellipse-45deg
 * (axes 5 : 3), which is unchanged.
 *
 * A built-in shape enters a config only when it is first chosen
 * (withShape). The exporter emits only the shapes in use, so an unused
 * built-in shape changes nothing.
 */

import { CNBConfig } from "../src/cnb-config.js";

/** The shapes, by name, in display order. */
const SHAPES = {
  "crotchet-minim": CNBConfig.createDefault().shapes["crotchet-minim"],
  "ellipse-45deg": {
    "displayName": "Ellipse 45deg",
    "svgPath": "M 102.891 102.887 C 8.182 197.596 -114.661 228.307 -171.486 171.481 C -228.311 114.656 -197.6 -8.186 -102.892 -102.895 C -57.411 -148.376 -2.952 -181.154 48.503 -194.018 C 99.959 -206.882 144.197 -198.778 171.485 -171.49 C 228.31 -114.665 197.6 8.178 102.891 102.887 Z",
    "svgHollowPath": "M 51.447 51.443 C -33.791 136.681 -125.924 182.746 -154.337 154.333 C -167.982 140.688 -164.807 111.342 -145.511 72.75 C -126.216 34.158 -92.38 -10.518 -51.447 -51.451 C -10.515 -92.384 34.162 -126.22 72.754 -145.515 C 111.346 -164.811 140.692 -167.985 154.336 -154.341 C 182.75 -125.928 136.684 -33.795 51.447 51.443 Z",
    "naturalHeight": 400,
    "naturalWidth": 400.029,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -164.9111
      },
      "crotchetDown": {
        "x": 0,
        "y": 164.9456
      },
      "minimUp": {
        "x": 0,
        "y": -164.9111
      },
      "minimDown": {
        "x": 0,
        "y": 164.9456
      }
    },
    "lilypondPath": "'(\n    (moveto 1.0289 -1.0289)\n    (curveto 0.0818 -1.976 -1.1466 -2.2831 -1.7149 -1.7148)\n    (curveto -2.2831 -1.1466 -1.976 0.0819 -1.0289 1.029)\n    (curveto -0.5741 1.4838 -0.0295 1.8115 0.485 1.9402)\n    (curveto 0.9996 2.0688 1.442 1.9878 1.7149 1.7149)\n    (curveto 2.2831 1.1467 1.976 -0.0818 1.0289 -1.0289)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 0.5145 -0.5144)\n    (curveto -0.3379 -1.3668 -1.2592 -1.8275 -1.5434 -1.5433)\n    (curveto -1.6798 -1.4069 -1.6481 -1.1134 -1.4551 -0.7275)\n    (curveto -1.2622 -0.3416 -0.9238 0.1052 -0.5145 0.5145)\n    (curveto -0.1052 0.9238 0.3416 1.2622 0.7275 1.4551)\n    (curveto 1.1135 1.6481 1.4069 1.6799 1.5434 1.5434)\n    (curveto 1.8275 1.2593 1.3668 0.338 0.5145 -0.5144)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.6491
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.6495
      },
      "minimUp": {
        "x": 0,
        "y": 1.6491
      },
      "minimDown": {
        "x": 0,
        "y": -1.6495
      }
    }
  },
  "kite-up": {
    "displayName": "Kite (up)",
    "svgPath": "M 0 -200 L 200 -100 L 0 200 L -200 -100 L 0 -200 Z",
    "svgHollowPath": "M 100 -100 L 0 100 L -100 -100 L 100 -100 Z",
    "naturalHeight": 400,
    "naturalWidth": 400,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -180
      },
      "crotchetDown": {
        "x": 0,
        "y": 180
      },
      "minimUp": {
        "x": 0,
        "y": -180
      },
      "minimDown": {
        "x": 0,
        "y": 180
      }
    },
    "lilypondPath": "'(\n    (moveto 0 2)\n    (lineto 2 1)\n    (lineto 0 -2)\n    (lineto -2 1)\n    (lineto 0 2)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 1 1)\n    (lineto 0 -1)\n    (lineto -1 1)\n    (lineto 1 1)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.8
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.8
      },
      "minimUp": {
        "x": 0,
        "y": 1.8
      },
      "minimDown": {
        "x": 0,
        "y": -1.8
      }
    }
  },
  "kite-down": {
    "displayName": "Kite (down)",
    "svgPath": "M 0 200 L -200 100 L 0 -200 L 200 100 L 0 200 Z",
    "svgHollowPath": "M -100 100 L 0 -100 L 100 100 L -100 100 Z",
    "naturalHeight": 400,
    "naturalWidth": 400,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -180
      },
      "crotchetDown": {
        "x": 0,
        "y": 180
      },
      "minimUp": {
        "x": 0,
        "y": -180
      },
      "minimDown": {
        "x": 0,
        "y": 180
      }
    },
    "lilypondPath": "'(\n    (moveto 0 -2)\n    (lineto -2 -1)\n    (lineto 0 2)\n    (lineto 2 -1)\n    (lineto 0 -2)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto -1 -1)\n    (lineto 0 1)\n    (lineto 1 -1)\n    (lineto -1 -1)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.8
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.8
      },
      "minimUp": {
        "x": 0,
        "y": 1.8
      },
      "minimDown": {
        "x": 0,
        "y": -1.8
      }
    }
  },
};

/**
 * The ovals (session 84), by name, offered by the notehead panel under More
 * ovals rather than among NAMES, so the Shape row stays short: the SVGs of
 * cnb/assets/shapes/ovals/ as the SVG importer reads them.
 */
const OVAL_SHAPES = {
  "ellipse-20deg": {
    "displayName": "Oval 20°, stems in the middle",
    "svgPath": "M 252.243 -91.809 C 287.95 6.297 203.964 126.931 64.654 177.636 C -74.656 228.34 -216.535 189.914 -252.243 91.809 C -287.95 -6.297 -203.964 -126.931 -64.654 -177.636 C 74.656 -228.34 216.535 -189.914 252.243 -91.809 Z",
    "svgHollowPath": "M 227.018 -82.628 C 244.872 -33.575 157.706 43.184 32.327 88.818 C -93.052 134.452 -209.165 131.681 -227.018 82.628 C -244.872 33.575 -157.706 -43.184 -32.327 -88.818 C 93.052 -134.452 209.165 -131.681 227.018 -82.628 Z",
    "naturalHeight": 400,
    "naturalWidth": 520.919,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -190.964
      },
      "crotchetDown": {
        "x": 0,
        "y": 190.964
      },
      "minimUp": {
        "x": 0,
        "y": -190.964
      },
      "minimDown": {
        "x": 0,
        "y": 190.964
      }
    },
    "lilypondPath": "'(\n    (moveto 2.5224 0.9181)\n    (curveto 2.8795 -0.063 2.0396 -1.2693 0.6465 -1.7764)\n    (curveto -0.7466 -2.2834 -2.1653 -1.8991 -2.5224 -0.9181)\n    (curveto -2.8795 0.063 -2.0396 1.2693 -0.6465 1.7764)\n    (curveto 0.7466 2.2834 2.1654 1.8991 2.5224 0.9181)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 2.2702 0.8263)\n    (curveto 2.4487 0.3358 1.5771 -0.4318 0.3233 -0.8882)\n    (curveto -0.9305 -1.3445 -2.0916 -1.3168 -2.2702 -0.8263)\n    (curveto -2.4487 -0.3358 -1.5771 0.4318 -0.3233 0.8882)\n    (curveto 0.9305 1.3445 2.0917 1.3168 2.2702 0.8263)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.9096
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.9096
      },
      "minimUp": {
        "x": 0,
        "y": 1.9096
      },
      "minimDown": {
        "x": 0,
        "y": -1.9096
      }
    }
  },
  "ellipse-25deg": {
    "displayName": "Oval 25°, stems in the middle",
    "svgPath": "M 236.768 -110.407 C 279.709 -18.32 208.515 105.762 77.751 166.738 C -53.012 227.714 -193.827 202.494 -236.768 110.407 C -279.709 18.32 -208.515 -105.762 -77.751 -166.738 C 53.012 -227.714 193.827 -202.494 236.768 -110.407 Z",
    "svgHollowPath": "M 213.091 -99.366 C 234.562 -53.323 156.563 28.491 38.876 83.369 C -78.811 138.247 -191.621 145.41 -213.091 99.366 C -234.562 53.323 -156.563 -28.491 -38.876 -83.369 C 78.811 -138.247 191.621 -145.41 213.091 -99.366 Z",
    "naturalHeight": 400,
    "naturalWidth": 498.55,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -188.133
      },
      "crotchetDown": {
        "x": 0,
        "y": 188.133
      },
      "minimUp": {
        "x": 0,
        "y": -188.133
      },
      "minimDown": {
        "x": 0,
        "y": 188.133
      }
    },
    "lilypondPath": "'(\n    (moveto 2.3677 1.1041)\n    (curveto 2.7971 0.1832 2.0852 -1.0576 0.7775 -1.6674)\n    (curveto -0.5301 -2.2771 -1.9383 -2.0249 -2.3677 -1.1041)\n    (curveto -2.7971 -0.1832 -2.0851 1.0576 -0.7775 1.6674)\n    (curveto 0.5301 2.2771 1.9383 2.0249 2.3677 1.1041)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 2.1309 0.9937)\n    (curveto 2.3456 0.5332 1.5656 -0.2849 0.3888 -0.8337)\n    (curveto -0.7881 -1.3825 -1.9162 -1.4541 -2.1309 -0.9937)\n    (curveto -2.3456 -0.5332 -1.5656 0.2849 -0.3888 0.8337)\n    (curveto 0.7881 1.3825 1.9162 1.4541 2.1309 0.9937)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.8813
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.8813
      },
      "minimUp": {
        "x": 0,
        "y": 1.8813
      },
      "minimDown": {
        "x": 0,
        "y": -1.8813
      }
    }
  },
  "ellipse-30deg": {
    "displayName": "Oval 30°, stems in the middle",
    "svgPath": "M 219.619 -126.797 C 268.935 -41.38 210.586 84.633 89.294 154.661 C -31.999 224.69 -170.304 212.214 -219.619 126.797 C -268.935 41.38 -210.586 -84.633 -89.294 -154.661 C 31.999 -224.69 170.304 -212.214 219.619 -126.797 Z",
    "svgHollowPath": "M 197.657 -114.118 C 222.315 -71.409 153.81 14.305 44.647 77.331 C -64.516 140.356 -173 156.826 -197.657 114.118 C -222.315 71.409 -153.81 -14.305 -44.647 -77.331 C 64.516 -140.356 173 -156.826 197.657 -114.118 Z",
    "naturalHeight": 400,
    "naturalWidth": 474.281,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -185.512
      },
      "crotchetDown": {
        "x": 0,
        "y": 185.512
      },
      "minimUp": {
        "x": 0,
        "y": -185.512
      },
      "minimDown": {
        "x": 0,
        "y": 185.512
      }
    },
    "lilypondPath": "'(\n    (moveto 2.1962 1.268)\n    (curveto 2.6894 0.4138 2.1059 -0.8463 0.8929 -1.5466)\n    (curveto -0.32 -2.2469 -1.703 -2.1221 -2.1962 -1.268)\n    (curveto -2.6893 -0.4138 -2.1059 0.8463 -0.8929 1.5466)\n    (curveto 0.32 2.2469 1.703 2.1221 2.1962 1.268)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 1.9766 1.1412)\n    (curveto 2.2232 0.7141 1.5381 -0.143 0.4465 -0.7733)\n    (curveto -0.6452 -1.4036 -1.73 -1.5683 -1.9766 -1.1412)\n    (curveto -2.2231 -0.7141 -1.5381 0.1431 -0.4465 0.7733)\n    (curveto 0.6452 1.4036 1.73 1.5683 1.9766 1.1412)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.8551
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.8551
      },
      "minimUp": {
        "x": 0,
        "y": 1.8551
      },
      "minimDown": {
        "x": 0,
        "y": -1.8551
      }
    }
  },
  "ellipse-45deg-1p42": {
    "displayName": "Oval 45°, stems in the middle",
    "svgPath": "M 163.507 -163.507 C 227.101 -99.914 205.449 24.843 115.146 115.146 C 24.843 205.449 -99.914 227.101 -163.507 163.507 C -227.101 99.914 -205.449 -24.843 -115.146 -115.146 C -24.843 -205.449 99.914 -227.101 163.507 -163.507 Z",
    "svgHollowPath": "M 147.157 -147.157 C 178.953 -115.36 138.845 -23.699 57.573 57.573 C -23.699 138.845 -115.36 178.953 -147.157 147.157 C -178.953 115.36 -138.845 23.699 -57.573 -57.573 C 23.699 -138.845 115.36 -178.953 147.157 -147.157 Z",
    "naturalHeight": 400,
    "naturalWidth": 400,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -180.82
      },
      "crotchetDown": {
        "x": 0,
        "y": 180.82
      },
      "minimUp": {
        "x": 0,
        "y": -180.82
      },
      "minimDown": {
        "x": 0,
        "y": 180.82
      }
    },
    "lilypondPath": "'(\n    (moveto 1.6351 1.6351)\n    (curveto 2.271 0.9991 2.0545 -0.2484 1.1515 -1.1515)\n    (curveto 0.2484 -2.0545 -0.9991 -2.271 -1.6351 -1.6351)\n    (curveto -2.271 -0.9991 -2.0545 0.2484 -1.1515 1.1515)\n    (curveto -0.2484 2.0545 0.9991 2.271 1.6351 1.6351)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 1.4716 1.4716)\n    (curveto 1.7895 1.1536 1.3885 0.237 0.5757 -0.5757)\n    (curveto -0.237 -1.3884 -1.1536 -1.7895 -1.4716 -1.4716)\n    (curveto -1.7895 -1.1536 -1.3884 -0.237 -0.5757 0.5757)\n    (curveto 0.237 1.3885 1.1536 1.7895 1.4716 1.4716)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.8082
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.8082
      },
      "minimUp": {
        "x": 0,
        "y": 1.8082
      },
      "minimDown": {
        "x": 0,
        "y": -1.8082
      }
    }
  },
  "ellipse-60deg": {
    "displayName": "Oval 60°, stems in the middle",
    "svgPath": "M 106.938 -185.222 C 178.977 -143.631 189.499 -26.987 130.438 75.309 C 71.378 177.604 -34.899 226.814 -106.938 185.222 C -178.977 143.631 -189.499 26.987 -130.438 -75.309 C -71.378 -177.604 34.899 -226.814 106.938 -185.222 Z",
    "svgHollowPath": "M 96.244 -166.7 C 132.264 -145.904 118.374 -54.412 65.219 37.654 C 12.065 129.72 -60.225 187.496 -96.244 166.7 C -132.264 145.904 -118.374 54.412 -65.219 -37.654 C -12.065 -129.72 60.225 -187.496 96.244 -166.7 Z",
    "naturalHeight": 399.999,
    "naturalWidth": 337.352,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 0,
        "y": -182.86
      },
      "crotchetDown": {
        "x": 0,
        "y": 182.86
      },
      "minimUp": {
        "x": 0,
        "y": -182.86
      },
      "minimDown": {
        "x": 0,
        "y": 182.86
      }
    },
    "lilypondPath": "'(\n    (moveto 1.0694 1.8522)\n    (curveto 1.7898 1.4363 1.895 0.2699 1.3044 -0.7531)\n    (curveto 0.7138 -1.776 -0.349 -2.2681 -1.0694 -1.8522)\n    (curveto -1.7898 -1.4363 -1.895 -0.2699 -1.3044 0.7531)\n    (curveto -0.7138 1.776 0.349 2.2681 1.0694 1.8522)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 0.9624 1.667)\n    (curveto 1.3226 1.459 1.1837 0.5441 0.6522 -0.3765)\n    (curveto 0.1207 -1.2972 -0.6023 -1.875 -0.9624 -1.667)\n    (curveto -1.3226 -1.459 -1.1837 -0.5441 -0.6522 0.3765)\n    (curveto -0.1206 1.2972 0.6023 1.875 0.9624 1.667)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 0,
        "y": 1.8286
      },
      "crotchetDown": {
        "x": 0,
        "y": -1.8286
      },
      "minimUp": {
        "x": 0,
        "y": 1.8286
      },
      "minimDown": {
        "x": 0,
        "y": -1.8286
      }
    }
  },
  "ellipse-20deg-side": {
    "displayName": "Oval 20°, stems on the sides",
    "svgPath": "M 252.243 -91.809 C 287.95 6.297 203.964 126.931 64.654 177.636 C -74.656 228.34 -216.535 189.914 -252.243 91.809 C -287.95 -6.297 -203.964 -126.931 -64.654 -177.636 C 74.656 -228.34 216.535 -189.914 252.243 -91.809 Z",
    "svgHollowPath": "M 227.018 -82.628 C 244.872 -33.575 157.706 43.184 32.327 88.818 C -93.052 134.452 -209.165 131.681 -227.018 82.628 C -244.872 33.575 -157.706 -43.184 -32.327 -88.818 C 93.052 -134.452 209.165 -131.681 227.018 -82.628 Z",
    "naturalHeight": 400,
    "naturalWidth": 520.919,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 240.96,
        "y": -44.829
      },
      "crotchetDown": {
        "x": -240.96,
        "y": 44.829
      },
      "minimUp": {
        "x": 240.96,
        "y": -44.829
      },
      "minimDown": {
        "x": -240.96,
        "y": 44.829
      }
    },
    "lilypondPath": "'(\n    (moveto 2.5224 0.9181)\n    (curveto 2.8795 -0.063 2.0396 -1.2693 0.6465 -1.7764)\n    (curveto -0.7466 -2.2834 -2.1653 -1.8991 -2.5224 -0.9181)\n    (curveto -2.8795 0.063 -2.0396 1.2693 -0.6465 1.7764)\n    (curveto 0.7466 2.2834 2.1654 1.8991 2.5224 0.9181)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 2.2702 0.8263)\n    (curveto 2.4487 0.3358 1.5771 -0.4318 0.3233 -0.8882)\n    (curveto -0.9305 -1.3445 -2.0916 -1.3168 -2.2702 -0.8263)\n    (curveto -2.4487 -0.3358 -1.5771 0.4318 -0.3233 0.8882)\n    (curveto 0.9305 1.3445 2.0917 1.3168 2.2702 0.8263)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 2.4096,
        "y": 0.4483
      },
      "crotchetDown": {
        "x": -2.4096,
        "y": -0.4483
      },
      "minimUp": {
        "x": 2.4096,
        "y": 0.4483
      },
      "minimDown": {
        "x": -2.4096,
        "y": -0.4483
      }
    }
  },
  "ellipse-25deg-side": {
    "displayName": "Oval 25°, stems on the sides",
    "svgPath": "M 236.768 -110.407 C 279.709 -18.32 208.515 105.762 77.751 166.738 C -53.012 227.714 -193.827 202.494 -236.768 110.407 C -279.709 18.32 -208.515 -105.762 -77.751 -166.738 C 53.012 -227.714 193.827 -202.494 236.768 -110.407 Z",
    "svgHollowPath": "M 213.091 -99.366 C 234.562 -53.323 156.563 28.491 38.876 83.369 C -78.811 138.247 -191.621 145.41 -213.091 99.366 C -234.562 53.323 -156.563 -28.491 -38.876 -83.369 C 78.811 -138.247 191.621 -145.41 213.091 -99.366 Z",
    "naturalHeight": 400,
    "naturalWidth": 498.55,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 229.775,
        "y": -52.874
      },
      "crotchetDown": {
        "x": -229.775,
        "y": 52.874
      },
      "minimUp": {
        "x": 229.775,
        "y": -52.874
      },
      "minimDown": {
        "x": -229.775,
        "y": 52.874
      }
    },
    "lilypondPath": "'(\n    (moveto 2.3677 1.1041)\n    (curveto 2.7971 0.1832 2.0852 -1.0576 0.7775 -1.6674)\n    (curveto -0.5301 -2.2771 -1.9383 -2.0249 -2.3677 -1.1041)\n    (curveto -2.7971 -0.1832 -2.0851 1.0576 -0.7775 1.6674)\n    (curveto 0.5301 2.2771 1.9383 2.0249 2.3677 1.1041)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 2.1309 0.9937)\n    (curveto 2.3456 0.5332 1.5656 -0.2849 0.3888 -0.8337)\n    (curveto -0.7881 -1.3825 -1.9162 -1.4541 -2.1309 -0.9937)\n    (curveto -2.3456 -0.5332 -1.5656 0.2849 -0.3888 0.8337)\n    (curveto 0.7881 1.3825 1.9162 1.4541 2.1309 0.9937)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 2.2978,
        "y": 0.5287
      },
      "crotchetDown": {
        "x": -2.2977,
        "y": -0.5287
      },
      "minimUp": {
        "x": 2.2978,
        "y": 0.5287
      },
      "minimDown": {
        "x": -2.2977,
        "y": -0.5287
      }
    }
  },
  "ellipse-30deg-side": {
    "displayName": "Oval 30°, stems on the sides",
    "svgPath": "M 219.619 -126.797 C 268.935 -41.38 210.586 84.633 89.294 154.661 C -31.999 224.69 -170.304 212.214 -219.619 126.797 C -268.935 41.38 -210.586 -84.633 -89.294 -154.661 C 31.999 -224.69 170.304 -212.214 219.619 -126.797 Z",
    "svgHollowPath": "M 197.657 -114.118 C 222.315 -71.409 153.81 14.305 44.647 77.331 C -64.516 140.356 -173 156.826 -197.657 114.118 C -222.315 71.409 -153.81 -14.305 -44.647 -77.331 C 64.516 -140.356 173 -156.826 197.657 -114.118 Z",
    "naturalHeight": 400,
    "naturalWidth": 474.281,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 217.641,
        "y": -59.208
      },
      "crotchetDown": {
        "x": -217.641,
        "y": 59.208
      },
      "minimUp": {
        "x": 217.641,
        "y": -59.208
      },
      "minimDown": {
        "x": -217.641,
        "y": 59.208
      }
    },
    "lilypondPath": "'(\n    (moveto 2.1962 1.268)\n    (curveto 2.6894 0.4138 2.1059 -0.8463 0.8929 -1.5466)\n    (curveto -0.32 -2.2469 -1.703 -2.1221 -2.1962 -1.268)\n    (curveto -2.6893 -0.4138 -2.1059 0.8463 -0.8929 1.5466)\n    (curveto 0.32 2.2469 1.703 2.1221 2.1962 1.268)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 1.9766 1.1412)\n    (curveto 2.2232 0.7141 1.5381 -0.143 0.4465 -0.7733)\n    (curveto -0.6452 -1.4036 -1.73 -1.5683 -1.9766 -1.1412)\n    (curveto -2.2231 -0.7141 -1.5381 0.1431 -0.4465 0.7733)\n    (curveto 0.6452 1.4036 1.73 1.5683 1.9766 1.1412)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 2.1764,
        "y": 0.5921
      },
      "crotchetDown": {
        "x": -2.1764,
        "y": -0.5921
      },
      "minimUp": {
        "x": 2.1764,
        "y": 0.5921
      },
      "minimDown": {
        "x": -2.1764,
        "y": -0.5921
      }
    }
  },
  "ellipse-45deg-side": {
    "displayName": "Oval 45°, stems on the sides",
    "svgPath": "M 163.507 -163.507 C 227.101 -99.914 205.449 24.843 115.146 115.146 C 24.843 205.449 -99.914 227.101 -163.507 163.507 C -227.101 99.914 -205.449 -24.843 -115.146 -115.146 C -24.843 -205.449 99.914 -227.101 163.507 -163.507 Z",
    "svgHollowPath": "M 147.157 -147.157 C 178.953 -115.36 138.845 -23.699 57.573 57.573 C -23.699 138.845 -115.36 178.953 -147.157 147.157 C -178.953 115.36 -138.845 23.699 -57.573 -57.573 C 23.699 -138.845 115.36 -178.953 147.157 -147.157 Z",
    "naturalHeight": 400,
    "naturalWidth": 400,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 180.5,
        "y": -67.386
      },
      "crotchetDown": {
        "x": -180.5,
        "y": 67.386
      },
      "minimUp": {
        "x": 180.5,
        "y": -67.386
      },
      "minimDown": {
        "x": -180.5,
        "y": 67.386
      }
    },
    "lilypondPath": "'(\n    (moveto 1.6351 1.6351)\n    (curveto 2.271 0.9991 2.0545 -0.2484 1.1515 -1.1515)\n    (curveto 0.2484 -2.0545 -0.9991 -2.271 -1.6351 -1.6351)\n    (curveto -2.271 -0.9991 -2.0545 0.2484 -1.1515 1.1515)\n    (curveto -0.2484 2.0545 0.9991 2.271 1.6351 1.6351)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 1.4716 1.4716)\n    (curveto 1.7895 1.1536 1.3885 0.237 0.5757 -0.5757)\n    (curveto -0.237 -1.3884 -1.1536 -1.7895 -1.4716 -1.4716)\n    (curveto -1.7895 -1.1536 -1.3884 -0.237 -0.5757 0.5757)\n    (curveto 0.237 1.3885 1.1536 1.7895 1.4716 1.4716)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 1.805,
        "y": 0.6739
      },
      "crotchetDown": {
        "x": -1.805,
        "y": -0.6739
      },
      "minimUp": {
        "x": 1.805,
        "y": 0.6739
      },
      "minimDown": {
        "x": -1.805,
        "y": -0.6739
      }
    }
  },
  "ellipse-60deg-side": {
    "displayName": "Oval 60°, stems on the sides",
    "svgPath": "M 106.938 -185.222 C 178.977 -143.631 189.499 -26.987 130.438 75.309 C 71.378 177.604 -34.899 226.814 -106.938 185.222 C -178.977 143.631 -189.499 26.987 -130.438 -75.309 C -71.378 -177.604 34.899 -226.814 106.938 -185.222 Z",
    "svgHollowPath": "M 96.244 -166.7 C 132.264 -145.904 118.374 -54.412 65.219 37.654 C 12.065 129.72 -60.225 187.496 -96.244 166.7 C -132.264 145.904 -118.374 54.412 -65.219 -37.654 C -12.065 -129.72 60.225 -187.496 96.244 -166.7 Z",
    "naturalHeight": 399.999,
    "naturalWidth": 337.352,
    "semitoneHeight": 4,
    "anchors": {
      "crotchetUp": {
        "x": 149.176,
        "y": -59.193
      },
      "crotchetDown": {
        "x": -149.176,
        "y": 59.193
      },
      "minimUp": {
        "x": 149.176,
        "y": -59.193
      },
      "minimDown": {
        "x": -149.176,
        "y": 59.193
      }
    },
    "lilypondPath": "'(\n    (moveto 1.0694 1.8522)\n    (curveto 1.7898 1.4363 1.895 0.2699 1.3044 -0.7531)\n    (curveto 0.7138 -1.776 -0.349 -2.2681 -1.0694 -1.8522)\n    (curveto -1.7898 -1.4363 -1.895 -0.2699 -1.3044 0.7531)\n    (curveto -0.7138 1.776 0.349 2.2681 1.0694 1.8522)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 0.9624 1.667)\n    (curveto 1.3226 1.459 1.1837 0.5441 0.6522 -0.3765)\n    (curveto 0.1207 -1.2972 -0.6023 -1.875 -0.9624 -1.667)\n    (curveto -1.3226 -1.459 -1.1837 -0.5441 -0.6522 0.3765)\n    (curveto -0.1206 1.2972 0.6023 1.875 0.9624 1.667)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": {
        "x": 1.4918,
        "y": 0.5919
      },
      "crotchetDown": {
        "x": -1.4918,
        "y": -0.5919
      },
      "minimUp": {
        "x": 1.4918,
        "y": 0.5919
      },
      "minimDown": {
        "x": -1.4918,
        "y": -0.5919
      }
    }
  },
};

/**
 * Built-in shapes for key-signature marks only (session 64, step-by-step
 * design §3.5), by name, not among the noteheads' NAMES. The parallelogram,
 * the Custom marks starting point's symbol: 2 semitones high and 4 wide,
 * leaning right, solid, stemless and taking no ledger lines; the exporter
 * converts its SVG path (no pre-baked LilyPond path).
 */
const SIGNATURE_SHAPES = {
  "parallelogram": {
    "displayName": "Parallelogram",
    "svgPath": "M -200 100 L 100 100 L 200 -100 L -100 -100 Z",
    "svgHollowPath": null,
    "naturalHeight": 200,
    "naturalWidth": 400,
    "semitoneHeight": 2,
    "anchors": null,
    "lilypondPath": null,
    "lilypondHollowPath": null,
    "lilypondAnchors": null,
    "ledgers": false,
  },
};

/**
 * The conventional noteheads (session 75, design
 * docs/planning/notehead-duration-design.md §5), by name, not among the
 * noteheads' NAMES: the Conventional noteheads design gives them. Each is
 * the operator's SVG under cnb/assets/shapes/conventional/, drawn with the
 * music-glyph-toolkit from LilyPond's Emmentaler glyphs (SIL OFL 1.1,
 * cnb/assets/fonts/OFL-Emmentaler.txt), as the SVG importer reads it:
 * crotchet-and-minim.svg the crotchet's head, solid, and the minim's,
 * hollow; semibreve.svg the semibreve; breve-with-bars-01.svg the breve,
 * the semibreve's head with its breve-bar-left and breve-bar-right paths
 * joined to it (single bars), each bar turned to wind as the head does so
 * that the two fill together. Each head is 2 semitones tall at its own
 * size; the breve's bars reach past its head, and its natural width is
 * the bars' extent. The breve and its hollow have no pre-baked LilyPond
 * path: the exporter converts their SVG paths.
 */
const CONVENTIONAL_SHAPES = {
  "conventional-crotchet": {
    "displayName": "Conventional crotchet",
    "svgPath": "M 120.122 -59.891 C 130.711 -38.652 128.211 -11.973 113.172 14.277 C 98.132 40.527 71.785 64.197 39.927 80.081 C 8.068 95.965 -26.691 102.761 -56.706 98.975 C -86.722 95.188 -109.533 81.129 -120.122 59.89 C -130.711 38.651 -128.211 11.973 -113.172 -14.277 C -98.132 -40.527 -71.785 -64.197 -39.927 -80.081 C -8.069 -95.965 26.691 -102.762 56.706 -98.976 C 86.722 -95.189 109.532 -81.13 120.122 -59.891 Z",
    "svgHollowPath": "M 100.102 -49.909 C 111.127 -27.796 75.248 12.476 19.964 40.041 C -35.321 67.604 -89.076 72.023 -100.102 49.908 C -111.127 27.795 -75.248 -12.477 -19.964 -40.041 C 35.321 -67.605 89.076 -72.023 100.102 -49.909 Z",
    "naturalHeight": 200,
    "naturalWidth": 253.168,
    "semitoneHeight": 2,
    "anchors": {
      "crotchetUp": { "x": 115.4726, "y": -31.5765 },
      "crotchetDown": { "x": -115.4726, "y": 31.5761 },
      "minimUp": { "x": 115.4726, "y": -31.5765 },
      "minimDown": { "x": -115.4726, "y": 31.5761 }
    },
    "lilypondPath": "'(\n    (moveto 1.2012 0.5989)\n    (curveto 1.3071 0.3865 1.2821 0.1197 1.1317 -0.1428)\n    (curveto 0.9813 -0.4053 0.7178 -0.642 0.3993 -0.8008)\n    (curveto 0.0807 -0.9597 -0.2669 -1.0276 -0.5671 -0.9898)\n    (curveto -0.8672 -0.9519 -1.0953 -0.8113 -1.2012 -0.5989)\n    (curveto -1.3071 -0.3865 -1.2821 -0.1197 -1.1317 0.1428)\n    (curveto -0.9813 0.4053 -0.7178 0.642 -0.3993 0.8008)\n    (curveto -0.0807 0.9597 0.2669 1.0276 0.5671 0.9898)\n    (curveto 0.8672 0.9519 1.0953 0.8113 1.2012 0.5989)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 1.001 0.4991)\n    (curveto 1.1113 0.278 0.7525 -0.1248 0.1996 -0.4004)\n    (curveto -0.3532 -0.676 -0.8908 -0.7202 -1.001 -0.4991)\n    (curveto -1.1113 -0.278 -0.7525 0.1248 -0.1996 0.4004)\n    (curveto 0.3532 0.6761 0.8908 0.7202 1.001 0.4991)\n    (closepath))",
    "lilypondAnchors": {
      "crotchetUp": { "x": 1.1547, "y": 0.3158 },
      "crotchetDown": { "x": -1.1547, "y": -0.3158 },
      "minimUp": { "x": 1.1547, "y": 0.3158 },
      "minimDown": { "x": -1.1547, "y": -0.3158 }
    }
  },
  "conventional-semibreve": {
    "displayName": "Conventional semibreve",
    "svgPath": "M 183.333 0.0 C 183.333 26.522 164.018 51.957 129.637 70.711 C 95.255 89.464 48.623 100.0 0.0 100.0 C -48.623 100.0 -95.254 89.464 -129.636 70.711 C -164.017 51.957 -183.333 26.522 -183.333 0.0 C -183.333 -26.522 -164.017 -51.957 -129.636 -70.711 C -95.254 -89.464 -48.623 -100.0 0.0 -100.0 C 48.623 -100.0 95.255 -89.464 129.637 -70.711 C 164.018 -51.957 183.333 -26.522 183.333 0.0 Z",
    "svgHollowPath": "M 37.184 74.578 C 21.36 82.467 2.267 82.176 -15.895 73.769 C -34.057 65.361 -49.8 49.526 -59.662 29.747 C -80.198 -11.442 -70.133 -58.149 -37.183 -74.578 C -4.232 -91.007 39.127 -70.935 59.663 -29.747 C 80.198 11.442 70.134 58.149 37.184 74.578 Z",
    "naturalHeight": 200,
    "naturalWidth": 366.666,
    "semitoneHeight": 2,
    "anchors": null,
    "lilypondPath": "'(\n    (moveto 1.8333 0)\n    (curveto 1.8333 -0.2652 1.6402 -0.5196 1.2964 -0.7071)\n    (curveto 0.9526 -0.8946 0.4862 -1 0 -1)\n    (curveto -0.4862 -1 -0.9525 -0.8946 -1.2964 -0.7071)\n    (curveto -1.6402 -0.5196 -1.8333 -0.2652 -1.8333 0)\n    (curveto -1.8333 0.2652 -1.6402 0.5196 -1.2964 0.7071)\n    (curveto -0.9525 0.8946 -0.4862 1 0 1)\n    (curveto 0.4862 1 0.9526 0.8946 1.2964 0.7071)\n    (curveto 1.6402 0.5196 1.8333 0.2652 1.8333 0)\n    (closepath))",
    "lilypondHollowPath": "'(\n    (moveto 0.3718 -0.7458)\n    (curveto 0.2136 -0.8247 0.0227 -0.8218 -0.159 -0.7377)\n    (curveto -0.3406 -0.6536 -0.498 -0.4953 -0.5966 -0.2975)\n    (curveto -0.802 0.1144 -0.7013 0.5815 -0.3718 0.7458)\n    (curveto -0.0423 0.9101 0.3913 0.7094 0.5966 0.2975)\n    (curveto 0.802 -0.1144 0.7013 -0.5815 0.3718 -0.7458)\n    (closepath))",
    "lilypondAnchors": null
  },
  "conventional-breve": {
    "displayName": "Conventional breve",
    "svgPath": "M 183.333 0.0 C 183.333 26.522 164.018 51.957 129.637 70.711 C 95.255 89.464 48.623 100.0 0.0 100.0 C -48.623 100.0 -95.254 89.464 -129.636 70.711 C -164.017 51.957 -183.333 26.522 -183.333 0.0 C -183.333 -26.522 -164.017 -51.957 -129.636 -70.711 C -95.254 -89.464 -48.623 -100.0 0.0 -100.0 C 48.623 -100.0 95.255 -89.464 129.637 -70.711 C 164.018 -51.957 183.333 -26.522 183.333 0.0 Z M -184.4674 -130.6875 C -176.481 -130.6875 -169.9466 -124.1531 -169.9466 -116.1667 L -169.9466 116.1667 C -169.9466 124.1531 -176.481 130.6875 -184.4674 130.6875 C -192.4539 130.6875 -198.9883 124.1531 -198.9883 116.1667 L -198.9883 -116.1667 C -198.9883 -124.1531 -192.4539 -130.6875 -184.4674 -130.6875 Z M 183.333 -130.6875 C 191.3195 -130.6875 197.8538 -124.1531 197.8538 -116.1667 L 197.8538 116.1667 C 197.8538 124.1531 191.3195 130.6875 183.333 130.6875 C 175.3465 130.6875 168.8122 124.1531 168.8122 116.1667 L 168.8122 -116.1667 C 168.8122 -124.1531 175.3465 -130.6875 183.333 -130.6875 Z",
    "svgHollowPath": "M 37.184 74.578 C 21.36 82.467 2.267 82.176 -15.895 73.769 C -34.057 65.361 -49.8 49.526 -59.662 29.747 C -80.198 -11.442 -70.133 -58.149 -37.183 -74.578 C -4.232 -91.007 39.127 -70.935 59.663 -29.747 C 80.198 11.442 70.134 58.149 37.184 74.578 Z",
    "naturalHeight": 200,
    "naturalWidth": 396.8421,
    "semitoneHeight": 2,
    "anchors": null,
    "lilypondPath": null,
    "lilypondHollowPath": null,
    "lilypondAnchors": null
  },
};

const ALL = { ...SHAPES, ...OVAL_SHAPES, ...SIGNATURE_SHAPES, ...CONVENTIONAL_SHAPES };

export const CNBBuiltinShapes = {

  /** The built-in notehead shape names, in display order (the notehead
   *  panel's; the key signature's own shapes are reached by name). */
  NAMES: Object.keys(SHAPES),

  /** The ovals (session 84), in display order, each with its angle in
   *  degrees and where its stems are: the notehead panel's More ovals. */
  OVALS: Object.keys(OVAL_SHAPES).map(name => ({
    name,
    angle: Number(name.match(/^ellipse-(\d+)deg/)[1]),
    stems: name.endsWith("-side") ? "sides" : "middle",
  })),

  /**
   * A copy of a built-in shape, or null for a name that is not one.
   * @param {string} name
   * @returns {object|null}
   */
  get(name) {
    return Object.hasOwn(ALL, name) ? JSON.parse(JSON.stringify(ALL[name])) : null;
  },

  /**
   * The config with a built-in shape added to config.shapes when it is not
   * there yet. A shape the config already has under that name is left as it
   * is, and so is a name that is not a built-in shape. The input is not
   * changed.
   * @param {object} config
   * @param {string} name
   * @returns {object}
   */
  withShape(config, name) {
    const shapes = config.shapes || {};
    if (Object.hasOwn(shapes, name) || !Object.hasOwn(ALL, name)) return config;
    return { ...config, shapes: { ...shapes, [name]: CNBBuiltinShapes.get(name) } };
  },
};
