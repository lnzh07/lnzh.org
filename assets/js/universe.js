/*
 * universe.js — the homepage sky, drawn with the same pen as the nav.
 *
 * The homepage is a small universe: a heavy scribbled core holds the title, and
 * each part of the site hovers around it as its own body — the blog a spiral
 * galaxy, the list a ringed planet (one ring per list, in the list page's own
 * colors), self a little world with a moon, the archive a dust cloud, the world
 * in my head a planet with a sprout. Everything here is wobbly pen line in
 * currentColor, so light / dark / nebula all ink it with no extra art files.
 *
 * Seeded: the same sky every visit (a place, not a screensaver). Any body can be
 * replaced by a real drawing: give its .body-art `has-art` + --slot-src (the
 * drawn-kit pattern) and the generated one steps aside.
 *
 * Loaded in <head> WITHOUT defer so the arrival class lands before first paint;
 * the drawing itself waits for DOMContentLoaded. Motion lives in CSS (spins,
 * hover-bob, the moon); this file draws, keeps stars off the words, and plays
 * the fall-in when you click a body.
 */
(function () {
    'use strict';

    var TAU = Math.PI * 2;
    var html = document.documentElement;
    var reduceMotion = !!(window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /* ---- arrival: the first homepage visit in a tab session gets the full
            fall-into-place; later ones (going home from a post) just appear. ---- */
    var first = true;
    try {
        first = !sessionStorage.getItem('lnzh-sky');
        sessionStorage.setItem('lnzh-sky', '1');
    } catch (e) { /* storage blocked: always arrive */ }
    html.classList.add(first ? 'sky-first' : 'sky-return');

    /* ---- seeded randomness + a smooth wobble for the pen hand ---- */
    function seeded(seed) {                      // mulberry32
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            var t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function wobble(r, k) {                      // seeded noise in ~[-1, 1]
        var h = [], sum = 0;
        for (var i = 0; i < (k || 3); i++) {
            var amp = 1 / (i + 1);
            h.push([1 + r() * 2.5 * (i + 1), r() * TAU, amp]);
            sum += amp;
        }
        return function (t) {
            var s = 0;
            for (var j = 0; j < h.length; j++) { s += h[j][2] * Math.sin(h[j][0] * t + h[j][1]); }
            return s / sum;
        };
    }

    function gauss(r) { return (r() + r() + r() + r() - 2) * 1.2; }   // soft bell, ~[-2.4, 2.4]

    /* ---- path builders (numbers only: no user data ever reaches markup) ---- */
    function n(v) { return Math.round(v * 10) / 10; }

    function line(pts) {                         // a smooth pen line through the points
        if (pts.length < 2) { return ''; }
        var d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
        for (var i = 1; i < pts.length - 1; i++) {
            var p = pts[i], q = pts[i + 1];
            d += 'Q' + n(p[0]) + ' ' + n(p[1]) + ' ' + n((p[0] + q[0]) / 2) + ' ' + n((p[1] + q[1]) / 2);
        }
        var z = pts[pts.length - 1];
        return d + 'L' + n(z[0]) + ' ' + n(z[1]);
    }

    function dot(x, y, rad) {                    // a pen tap (closed, for one-path fills)
        return 'M' + n(x - rad) + ' ' + n(y) +
            'a' + n(rad) + ' ' + n(rad) + ' 0 1 0 ' + n(rad * 2) + ' 0' +
            'a' + n(rad) + ' ' + n(rad) + ' 0 1 0 ' + n(-rad * 2) + ' 0';
    }

    function el(tag, d, attrs) { return '<' + tag + ' d="' + d + '"' + (attrs || '') + '/>'; }

    function svg(w, h, body, cls) {
        return '<svg class="' + (cls || 'pen') + '" viewBox="' + n(-w / 2) + ' ' + n(-h / 2) + ' ' + w + ' ' + h +
            '" width="' + w + '" height="' + h + '" fill="none" stroke="currentColor" stroke-linecap="round" ' +
            'stroke-linejoin="round" focusable="false" aria-hidden="true">' + body + '</svg>';
    }

    /* ---- the pen's vocabulary ---- */

    // The site's star: three or four crossing strokes, the first one long and
    // near-upright — the same scratchy asterisk as the nav's hand-drawn stars.
    function star(r, x, y, size) {
        var k = r() < 0.55 ? 3 : 4, base = -Math.PI / 2 + (r() - 0.5) * 0.5, d = '';
        for (var i = 0; i < k; i++) {
            var a = base + i * Math.PI / k + (r() - 0.5) * 0.3;
            var L = size * (i === 0 ? 0.62 : 0.46) * (0.85 + r() * 0.3);
            var ox = (r() - 0.5) * size * 0.1, oy = (r() - 0.5) * size * 0.1;
            var c = Math.cos(a), s = Math.sin(a);
            var x1 = x + ox - c * L, y1 = y + oy - s * L;
            var x2 = x + ox + c * L * (0.8 + r() * 0.35), y2 = y + oy + s * L * (0.8 + r() * 0.35);
            var bend = (r() - 0.5) * size * 0.14;
            d += 'M' + n(x1) + ' ' + n(y1) + 'Q' + n((x1 + x2) / 2 - s * bend) + ' ' +
                n((y1 + y2) / 2 + c * bend) + ' ' + n(x2) + ' ' + n(y2);
        }
        return d;
    }

    // A hand-drawn loop that doesn't quite close (the pen overshoots its start).
    function loop(r, cx, cy, rx, ry) {
        var w = wobble(r, 3), a0 = r() * TAU, sweep = TAU + 0.3 + r() * 0.35;
        var steps = Math.max(30, Math.round(rx * 1.8)), pts = [];
        for (var i = 0; i <= steps; i++) {
            var t = i / steps, a = a0 + sweep * t;
            var k = 1 + 0.03 * w(t * 5) + 0.045 * (t - 0.5);
            pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * (ry || rx) * k]);
        }
        return line(pts);
    }

    // An arc of a tilted ellipse, drawn by hand (rings, orbits).
    function arc(r, cx, cy, rx, ry, tilt, a0, a1) {
        var w = wobble(r, 2), pts = [], steps = Math.max(16, Math.round(Math.abs(a1 - a0) * rx / 3));
        var ct = Math.cos(tilt), st = Math.sin(tilt);
        for (var i = 0; i <= steps; i++) {
            var a = a0 + (a1 - a0) * i / steps, k = 1 + 0.022 * w(a * 2);
            var x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
            pts.push([cx + x * ct - y * st, cy + x * st + y * ct]);
        }
        return line(pts);
    }

    // Parallel hatching over the far side of a sphere, beyond a soft terminator.
    function shade(r, cx, cy, rad, dirA, gap) {
        var hx = Math.cos(dirA + 0.95), hy = Math.sin(dirA + 0.95);   // stroke direction
        var px = -hy, py = hx;                                        // step direction
        var sx = Math.cos(dirA), sy = Math.sin(dirA), d = '';
        for (var o = -rad + gap * 0.6; o < rad; o += gap * (0.85 + r() * 0.3)) {
            var half = Math.sqrt(Math.max(0, rad * rad - o * o)) * 0.9;
            var mx = cx + px * o, my = cy + py * o, t0 = null, t1 = null;
            for (var t = -half; t <= half; t += 0.75) {
                var x = mx + hx * t, y = my + hy * t;
                var depth = ((x - cx) * sx + (y - cy) * sy) / rad;
                if (depth > 0.22 + 0.1 * Math.sin(t * 0.4 + o)) {
                    if (t0 === null) { t0 = t; }
                    t1 = t;
                }
            }
            if (t0 !== null && t1 - t0 > 1.5) {
                var j = (r() - 0.5);
                d += 'M' + n(mx + hx * t0 + j) + ' ' + n(my + hy * t0) +
                    'L' + n(mx + hx * t1) + ' ' + n(my + hy * t1 + j);
            }
        }
        return d;
    }

    // An irregular ink pool (the dense middle where the pen rested).
    function blot(r, cx, cy, rad) {
        var w = wobble(r, 4), pts = [], steps = 26;
        for (var i = 0; i <= steps; i++) {
            var a = (i / steps) * TAU, k = 1 + 0.2 * w(a);
            pts.push([cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k]);
        }
        return line(pts) + 'Z';
    }

    // A scribble spiraling into a heavy middle: tight turns inside, loose
    // outside, every turn a little off (the hand drifts, the radius breathes).
    // Returned outside -> in, so drawing it on reads as falling in.
    function vortex(r, R, turns, grain) {
        var w1 = wobble(r, 3), w2 = wobble(r, 2), dX = wobble(r, 2), dY = wobble(r, 2);
        var pts = [], max = turns * TAU, steps = Math.round(turns * 60);
        for (var i = 0; i <= steps; i++) {
            var t = i / steps, a = t * max;
            var rad = R * Math.pow(t, grain) * (1 + 0.1 * w1(a * 0.45) + 0.045 * w2(a * 2.1));
            pts.push([Math.cos(a) * rad + dX(a * 0.08) * R * 0.05,
                      Math.sin(a) * rad + dY(a * 0.09) * R * 0.05]);
        }
        return { pts: pts.reverse(), end: max };
    }

    // Tip a flat drawing into a disk seen at an angle: squash, then tilt.
    // Done in the numbers (not CSS) so the pen keeps one even width.
    function tipped(pts, tip, tilt) {
        var c = Math.cos(tilt), s = Math.sin(tilt), out = [];
        for (var i = 0; i < pts.length; i++) {
            var x = pts[i][0], y = pts[i][1] * tip;
            out.push([x * c - y * s, x * s + y * c]);
        }
        return out;
    }

    // A log-spiral arm leaving the disk, broken where the pen skipped; `upto`
    // stops the pen early (a fraction of the winding) without changing its
    // pitch. Segments are returned tip-first (drawn inward, like everything here).
    function arm(r, R, phase, reach, wind, upto) {
        var b = Math.log(reach) / wind, end = wind * (upto || 1);
        var segs = [], cur = [], steps = Math.round(end * 40);
        for (var i = 0; i <= steps; i++) {
            var phi = (i / steps) * end, rad = R * Math.exp(b * phi), a = phase + phi;
            cur.push([Math.cos(a) * rad, Math.sin(a) * rad]);
            if (cur.length > 5 && r() < 0.07 && i < steps - 4) {
                segs.push(cur.reverse());
                cur = [];
                i += 1 + Math.floor(r() * 2);
            }
        }
        if (cur.length > 1) { segs.push(cur.reverse()); }
        return segs.reverse();
    }

    // An arm sketched the way old observatory drawings did it: a bundle of
    // short strokes laid along the spiral, dense near the core, sparse out.
    function armStrokes(r, R, phase, reach, wind, count) {
        var b = Math.log(reach) / wind, out = [];
        for (var i = 0; i < count; i++) {
            var u = Math.pow(r(), 1.2), phi0 = u * wind * 0.92;
            var len = Math.min((0.16 + r() * 0.3) * (1 - u * 0.55), wind - phi0);
            var off = gauss(r) * 0.045 * (0.6 + u);
            var pts = [];
            for (var k = 0; k <= 7; k++) {
                var phi = phi0 + len * k / 7, rad = R * Math.exp(b * phi) * (1 + off);
                pts.push([Math.cos(phase + phi) * rad, Math.sin(phase + phi) * rad]);
            }
            out.push(pts);
        }
        return out;
    }

    // Pen taps scattered along an arm, thinning toward its tip.
    function armDust(r, R, phase, reach, wind, count, spread) {
        var b = Math.log(reach) / wind, d = '';
        for (var i = 0; i < count; i++) {
            var u = Math.pow(r(), 0.8), phi = u * wind, rad = R * Math.exp(b * phi);
            var a = phase + phi + gauss(r) * 0.06;
            var off = gauss(r) * spread * (0.4 + u);
            d += dot(Math.cos(a) * (rad + off), Math.sin(a) * (rad + off), 0.45 + r() * 0.8 * (1 - u * 0.6));
        }
        return d;
    }

    /* ---- the bodies ---- */
    var DRAW = {

        // Home: the heaviest ink on the page — a scribble wound tight into a
        // blot, unravelling into two dusty arms. Drawn already tipped into a
        // disk (see tipped), and still: the life is in how it arrives.
        core: function () {
            var r = seeded(11), R = 108, TIP = 0.46, TILT = -0.12, w = 560, h = 260;
            var REACH = 2.3, WIND = 2.2, b = Math.log(REACH) / WIND;
            var v = vortex(r, R, 12, 1.55), inner = vortex(seeded(12), R * 0.38, 7, 1.15);
            var arms = '', strokes = '', dust = '', stars = '';
            [0, Math.PI].forEach(function (ph, i) {
                var phase = v.end + ph;
                arm(r, R * 0.97, phase, REACH, WIND, 0.8).forEach(function (seg) { arms += line(tipped(seg, TIP, TILT)); });
                armStrokes(r, R, phase, REACH, WIND, 26).forEach(function (seg) { strokes += line(tipped(seg, TIP, TILT)); });
                for (var k = 0; k < 90 + i * 14; k++) {
                    var u = Math.pow(r(), 0.75), phi = u * WIND, rad = R * Math.exp(b * phi);
                    var a = phase + phi + gauss(r) * 0.07, off = gauss(r) * 7 * (0.5 + u);
                    var q = tipped([[Math.cos(a) * (rad + off), Math.sin(a) * (rad + off)]], TIP, TILT)[0];
                    dust += dot(q[0], q[1], 0.45 + r() * 0.85 * (1 - u * 0.5));
                }
                for (var m = 0; m < 3; m++) {
                    var sphi = 0.3 + r() * (WIND - 0.4), sr = R * Math.exp(b * sphi) + gauss(r) * 6;
                    var sq = tipped([[Math.cos(phase + sphi) * sr, Math.sin(phase + sphi) * sr]], TIP, TILT)[0];
                    stars += star(r, sq[0], sq[1], 6 + r() * 4);
                }
            });
            return svg(w, h,
                el('path', arms, ' class="arms" stroke-width="1.1" opacity=".45"') +
                el('path', strokes, ' class="arms" stroke-width="1.15" opacity=".85"') +
                el('path', dust, ' class="dust" fill="currentColor" stroke="none" opacity=".55"') +
                el('path', stars, ' class="dust" stroke-width="1.05" opacity=".8"') +
                el('path', line(tipped(v.pts, TIP, TILT)), ' class="swirl" pathLength="1" stroke-width="1.35"') +
                el('path', line(tipped(inner.pts, TIP, TILT)), ' class="swirl-in" pathLength="1" stroke-width="1.6"') +
                el('path', blot(r, 0, 0, 6.5), ' class="blot" fill="currentColor" stroke="none"'));
        },

        // Blog: an open two-armed spiral galaxy, its arms sketched in two
        // passes and dusted with posts-as-stars.
        blog: function () {
            var r = seeded(23), R = 17, s = 200, body = '', arms = '', dust = '';
            var bulge = vortex(r, R, 5, 1.25);
            [0, Math.PI].forEach(function (ph) {
                for (var pass = 0; pass < 2; pass++) {
                    arm(r, R * (1 + pass * 0.12), bulge.end + ph + pass * 0.12, 4.2, 3 - pass * 0.4)
                        .forEach(function (seg) { arms += line(seg); });
                }
                dust += armDust(r, R, bulge.end + ph, 4.2, 3, 80, 6);
            });
            var stars = '';
            for (var i = 0; i < 5; i++) {
                var a = r() * TAU, rad = R * (2 + r() * 3.4);
                stars += star(r, Math.cos(a) * rad, Math.sin(a) * rad, 5 + r() * 4);
            }
            body += el('path', arms, ' stroke-width="1.25"');
            body += el('path', dust, ' fill="currentColor" stroke="none" opacity=".7"');
            body += el('path', stars, ' stroke-width="1.1"');
            body += el('path', line(bulge.pts), ' stroke-width="1.5"');
            body += el('path', blot(r, 0, 0, 4.4), ' fill="currentColor" stroke="none"');
            return svg(s, s, body);
        },

        // List: a ringed planet — six rings, one per list, in the list page's
        // own header colors. Rings pass behind the planet, then in front.
        list: function () {
            var r = seeded(37), w = 190, h = 120, R = 25, tilt = -0.2, back = '', front = '';
            var colors = ['coral', 'amber', 'olive', 'green', 'teal', 'violet'];
            colors.forEach(function (c, i) {
                var rx = 42 + i * 5.2, ry = rx * 0.27;
                var cls = ' stroke="var(--cat-' + c + ')" stroke-width="1.5"';
                back += el('path', arc(r, 0, 2, rx, ry, tilt, Math.PI - 0.08, TAU + 0.08), cls);
                front += el('path', arc(r, 0, 2, rx, ry, tilt, -0.06, Math.PI + 0.06), cls);
            });
            var rim = loop(r, 0, 0, R, R);
            var planet = el('path', rim + 'Z', ' class="occlude" stroke="none"') +
                el('path', rim, ' stroke-width="1.5"') +
                el('path', shade(r, 0, 0, R, 0.9, 3.6), ' stroke-width="1" opacity=".8"');
            return svg(w, h, back + planet + front);
        },

        // Self: a small world with craters and one moon on a slow orbit (SMIL,
        // so it scales with the drawing; two moons swap so it passes behind).
        self: function () {
            var r = seeded(41), w = 140, h = 96, R = 21, tilt = -0.26, rx = 50, ry = 14;
            var ct = Math.cos(tilt), st = Math.sin(tilt);
            function at(a) {
                var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
                return [x * ct - y * st, x * st + y * ct];
            }
            // The orbit as a motion path: rightmost point, through the front
            // (lower) half, then round the back. Paced, so half the time = half
            // the way round = the moment it slips behind the planet.
            var orbit = '', backDots = '', frontDots = '';
            for (var i = 0; i <= 96; i++) {
                var p = at((i / 96) * TAU);
                orbit += (i ? 'L' : 'M') + n(p[0]) + ' ' + n(p[1]);
            }
            for (var j = 0; j < 46; j++) {
                var a = (j / 46) * TAU, q = at(a), tap = dot(q[0], q[1], 0.55);
                if (Math.sin(a) < 0) { backDots += tap; } else { frontDots += tap; }
            }
            var moonRim = loop(seeded(43), 0, 0, 5, 5);
            function moon(vis) {
                return '<g class="moon" visibility="hidden">' +
                    el('path', moonRim + 'Z', ' class="occlude" stroke="none"') +
                    el('path', moonRim, ' stroke-width="1.3"') +
                    '<animateMotion dur="34s" repeatCount="indefinite" path="' + orbit + '"/>' +
                    '<animate attributeName="visibility" values="' + vis + '" keyTimes="0;0.5" ' +
                    'calcMode="discrete" dur="34s" repeatCount="indefinite"/></g>';
            }
            var craters = '';
            [[-8, 7, 4.4], [7, -10, 1.7], [-4, -4, 1.3]].forEach(function (c) {
                craters += loop(r, c[0], c[1], c[2], c[2] * 0.8);
            });
            var rim = loop(r, 0, 0, R, R);
            var body = el('path', backDots, ' fill="currentColor" stroke="none" opacity=".55"') +
                moon('hidden;visible') +
                el('path', rim + 'Z', ' class="occlude" stroke="none"') +
                el('path', rim, ' stroke-width="1.5"') +
                el('path', craters, ' stroke-width="1"') +
                el('path', shade(r, 0, 0, R, 0.7, 3.4), ' stroke-width="1" opacity=".8"') +
                el('path', frontDots, ' fill="currentColor" stroke="none" opacity=".55"') +
                moon('visible;hidden');
            return svg(w, h, body);
        },

        // The world in my head: a hatched little planet growing a sprout.
        world: function () {
            var r = seeded(53), w = 110, h = 120, R = 25, cy = 14, body = '';
            var rim = loop(r, 0, cy, R, R);
            body += el('path', rim + 'Z', ' class="occlude" stroke="none"');
            body += el('path', rim, ' stroke-width="1.5"');
            body += el('path', shade(r, 0, cy, R, 2.5, 3.3), ' stroke-width="1" opacity=".8"');
            var grass = '';
            for (var i = 0; i < 3; i++) {
                var gx = -14 + i * 9 + (r() - 0.5) * 4, gy = cy - Math.sqrt(R * R - gx * gx);
                grass += 'M' + n(gx) + ' ' + n(gy) + 'L' + n(gx + (r() - 0.5) * 2) + ' ' + n(gy - 3 - r() * 2);
            }
            body += el('path', grass, ' stroke-width="1"');
            var top = cy - R;
            var stem = line([[1, top + 1], [0, top - 7], [2.5, top - 14], [1.5, top - 20]]);
            var leafL = 'M1.5 ' + n(top - 15) + 'Q' + n(-9) + ' ' + n(top - 25) + ' ' + n(-15) + ' ' + n(top - 18) +
                'Q' + n(-7) + ' ' + n(top - 11) + ' 1.5 ' + n(top - 15) + 'Z';
            var leafR = 'M2 ' + n(top - 19) + 'Q' + n(9) + ' ' + n(top - 31) + ' ' + n(17) + ' ' + n(top - 27) +
                'Q' + n(11) + ' ' + n(top - 16) + ' 2 ' + n(top - 19) + 'Z';
            body += '<g class="sprout">' + el('path', stem, ' stroke-width="1.4"') +
                el('path', leafL + leafR, ' class="leaf" stroke-width="1.2"') + '</g>';
            return svg(w, h, body);
        },

        // Archive: the back rooms as a dust cloud — old, cold, a little dim.
        archive: function () {
            var r = seeded(67), w = 190, h = 120, clumps = [], d = '', wisps = '', stars = '';
            for (var i = 0; i < 5; i++) {
                clumps.push([(r() - 0.5) * 92, (r() - 0.5) * 40, 14 + r() * 16, 9 + r() * 9]);
            }
            for (var j = 0; j < 340; j++) {
                var c = clumps[j % clumps.length];
                d += dot(c[0] + gauss(r) * c[2], c[1] + gauss(r) * c[3], 0.4 + r() * 0.7);
            }
            for (var k = 0; k < 4; k++) {
                var y0 = (r() - 0.5) * 36, x0 = -70 + r() * 30, len = 70 + r() * 60, pts = [];
                for (var t = 0; t <= 12; t++) {
                    pts.push([x0 + len * t / 12, y0 + Math.sin(t * 0.5 + k) * 6 + (r() - 0.5) * 1.5]);
                }
                wisps += line(pts);
            }
            for (var m = 0; m < 3; m++) {
                stars += star(r, (r() - 0.5) * 120, (r() - 0.5) * 60, 6 + r() * 3);
            }
            return svg(w, h,
                el('path', wisps, ' stroke-width=".9" opacity=".35" stroke-dasharray="7 5"') +
                el('path', d, ' fill="currentColor" stroke="none" opacity=".62"') +
                el('path', stars, ' stroke-width="1.1"'));
        }
    };

    function drawBodies() {
        var slots = document.querySelectorAll('[data-draw]');
        for (var i = 0; i < slots.length; i++) {
            var slot = slots[i], kind = slot.getAttribute('data-draw');
            if (!DRAW[kind] || slot.closest('.has-art')) { continue; }
            var spin = slot.querySelector('.spin') || slot;
            spin.innerHTML = DRAW[kind]();
        }
        if (reduceMotion) {           // hold the moon still (SMIL ignores CSS)
            var svgs = document.querySelectorAll('.universe svg');
            for (var j = 0; j < svgs.length; j++) {
                if (svgs[j].pauseAnimations) { svgs[j].pauseAnimations(); svgs[j].setCurrentTime(9); }
            }
        }
    }

    /* ---- the sky: stars + orbits, scattered around (never under) the words ---- */
    function drawSky() {
        var uni = document.querySelector('.universe'), sky = uni && uni.querySelector('.sky');
        if (!sky) { return; }
        var box = uni.getBoundingClientRect(), W = Math.round(box.width), H = Math.round(box.height);
        if (!W || !H) { return; }

        // Measure where the words and bodies rest (not where the arrival
        // animation has them this instant).
        uni.classList.add('is-measuring');
        var keep = [], keepSel = '.core h1, .core p, .body-link, .invite';
        var nodes = uni.querySelectorAll(keepSel);
        for (var i = 0; i < nodes.length; i++) {
            var b = nodes[i].getBoundingClientRect();
            if (!b.width) { continue; }
            keep.push([b.left - box.left - 16, b.top - box.top - 12, b.right - box.left + 16, b.bottom - box.top + 12]);
        }
        var art = uni.querySelector('.core-art'), ab = art ? art.getBoundingClientRect() : null;
        var homes = [], arts = uni.querySelectorAll('.body-art');
        for (var h = 0; h < arts.length; h++) {
            var hb = arts[h].getBoundingClientRect();
            homes.push([hb.left - box.left + hb.width / 2, hb.top - box.top + hb.height / 2]);
        }
        uni.classList.remove('is-measuring');
        var cx = ab ? ab.left - box.left + ab.width / 2 : W / 2;
        var cy = ab ? ab.top - box.top + ab.height / 2 : H / 2;
        function clear(x, y) {
            for (var k = 0; k < keep.length; k++) {
                var q = keep[k];
                if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) { return false; }
            }
            var ex = (x - cx) / 250, ey = (y - cy) / 92;     // and off the core's disk
            return ex * ex + ey * ey > 1;
        }

        var r = seeded(7), stars = '', twinkle = '', dust = '';
        var count = Math.round(W * H / 15000), placed = 0, tries = 0;
        while (placed < count && tries < count * 12) {
            tries++;
            var x = 8 + r() * (W - 16), y = 8 + r() * (H - 16);
            if (!clear(x, y)) { continue; }
            placed++;
            var size = 4 + Math.pow(r(), 2.2) * 11;
            var d = star(r, x, y, size);
            if (r() < 0.16) {
                twinkle += el('path', d, ' class="tw" style="animation-delay:-' + n(r() * 6) + 's" stroke-width="1.05"');
            } else {
                stars += d;
            }
        }
        for (var j = 0; j < count * 2.2; j++) {
            var dx = r() * W, dy = r() * H;
            if (clear(dx, dy)) { dust += dot(dx, dy, 0.5 + r() * 0.7); }
        }

        // Orbits: every body rides one. Radii come from where the bodies sit,
        // measured in the core's tipped frame; bodies at similar distances share
        // a path, and one more rings close in, so the pull reads at a glance.
        var ASPECT = 0.5, TILT = -0.07, ct = Math.cos(TILT), st = Math.sin(TILT), radii = [];
        for (var o = 0; o < homes.length; o++) {
            var ox = homes[o][0] - cx, oy = homes[o][1] - cy;
            radii.push(Math.hypot(ox * ct + oy * st, (-ox * st + oy * ct) / ASPECT));
        }
        radii.sort(function (a, b) { return a - b; });
        var rings = [];
        for (var q = 0; q < radii.length; q++) {
            var last = rings[rings.length - 1];
            if (last && radii[q] - last[0] / last[1] < (last[0] / last[1]) * 0.14) { last[0] += radii[q]; last[1]++; }
            else { rings.push([radii[q], 1]); }
        }
        rings = rings.map(function (g) { return g[0] / g[1]; });
        if (rings.length) { rings.unshift(rings[0] * 0.56); }
        var orbits = '';
        rings.forEach(function (rx, k) {
            var ry = rx * ASPECT, w = wobble(seeded(90 + k), 2);
            var steps = Math.round(Math.PI * (rx + ry) / 8.5);
            for (var s2 = 0; s2 < steps; s2++) {
                var a = (s2 / steps) * TAU, kk = 1 + 0.01 * w(a * 3);
                var ex = Math.cos(a) * rx * kk, ey = Math.sin(a) * ry * kk;
                var px = cx + ex * ct - ey * st, py = cy + ex * st + ey * ct;
                if (px < -4 || py < -4 || px > W + 4 || py > H + 4) { continue; }
                if (clear(px, py)) { orbits += dot(px, py, 0.75); }
            }
        });

        sky.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H +
            '" fill="none" stroke="currentColor" stroke-linecap="round" focusable="false" aria-hidden="true">' +
            el('path', orbits, ' class="orbit" fill="currentColor" stroke="none"') +
            el('path', dust, ' class="dust" fill="currentColor" stroke="none"') +
            el('path', stars, ' class="stars" stroke-width="1.05"') + twinkle + '</svg>';
    }

    /* ---- settle: each body arrives from a little farther out, pulled in ---- */
    function aimArrivals() {
        var uni = document.querySelector('.universe'), art = uni && uni.querySelector('.core-art');
        if (!art) { return; }
        var c = art.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
        var bodies = uni.querySelectorAll('.body, .invite--loose');
        for (var i = 0; i < bodies.length; i++) {
            var b = bodies[i].getBoundingClientRect();
            var dx = b.left + b.width / 2 - cx, dy = b.top + b.height / 2 - cy, len = Math.hypot(dx, dy) || 1;
            bodies[i].style.setProperty('--out-x', n(dx / len) + '');
            bodies[i].style.setProperty('--out-y', n(dy / len) + '');
        }
    }

    /* ---- travel: clicking a body falls into it before the page changes ---- */
    function wireTravel() {
        var uni = document.querySelector('.universe');
        if (!uni) { return; }
        function bodyFor(url) {
            var links = uni.querySelectorAll('.body-link');
            for (var i = 0; i < links.length; i++) {
                if (new URL(links[i].href, location.href).pathname === url.pathname) { return links[i]; }
            }
            return null;
        }
        uni.addEventListener('click', function (e) {
            var a = e.target.closest ? e.target.closest('a[href]') : null;
            if (!a || e.defaultPrevented || e.button !== 0 ||
                e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
            if (a.target && a.target !== '_self') { return; }
            var url = new URL(a.href, location.href);
            if (url.origin !== location.origin || url.pathname === location.pathname) { return; }
            if (reduceMotion) { return; }                       // just go
            e.preventDefault();
            var dest = bodyFor(url) || a, art = dest.querySelector('.body-art') || dest;
            var b = art.getBoundingClientRect(), u = uni.getBoundingClientRect();
            uni.style.transformOrigin = n(b.left + b.width / 2 - u.left) + 'px ' + n(b.top + b.height / 2 - u.top) + 'px';
            document.body.classList.add('is-leaving');
            window.setTimeout(function () { location.href = url.href; }, 520);
        });
        // Back from the page we fell into (bfcache): come back out of it.
        window.addEventListener('pageshow', function (e) {
            if (e.persisted) { document.body.classList.remove('is-leaving'); }
        });
    }

    function init() {
        if (!document.querySelector('.universe')) { return; }
        drawBodies();
        aimArrivals();
        drawSky();
        wireTravel();
        var t = 0, lastW = window.innerWidth;
        window.addEventListener('resize', function () {
            window.clearTimeout(t);
            t = window.setTimeout(function () {
                // phones fire resize as the URL bar slides; only redraw on real width changes
                if (Math.abs(window.innerWidth - lastW) < 2 && window.innerWidth < 800) { return; }
                lastW = window.innerWidth;
                drawSky();
            }, 160);
        });
        if (document.fonts && document.fonts.ready) {   // text metrics settle once fonts land
            document.fonts.ready.then(drawSky);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
