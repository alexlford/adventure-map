# Air Force Marathon 5K — 2026 course reconstruction

The official 2026 course page (https://www.usafmarathon.com/course-maps/) displays https://www.usafmarathon.com/wp-content/uploads/2026/06/2025-5K-Course-Map.png while its text download link still resolves to a 2023-named PDF. Both show the same course topology; use the image currently published under the 2026 heading as the primary source. Wright State's campus map (https://www.wright.edu/maps) provides additional campus context.

The reconstruction follows Raider Road north, University Boulevard west and southwest, the campus out-and-back, the campus loop, and the curved connector back to Raider Road beside the Nutter Center. Road/path centerlines come from OpenStreetMap contributors (ODbL 1.0), retrieved January 1, 2027. The versioned source records the selected nodes, ordered path, map hash, URLs, and uncertainty. The organizer schematic determines the course sequence; the base map supplies approximate geographic placement.

The organizer map is close to true scale. A least-squares fit on five intersections shared with OpenStreetMap places it to within 5 px of the rendered image (about 9 m). With that fit:

- roads follow OpenStreetMap centerlines;
- the campus section, where the mapped paths do not match the drawn line, is traced from the organizer map;
- the start and finish are the organizer's markers, both on Raider Road.

The result has 196 vertices and measures 5.1041 km without rescaling. Half of it lies within 4 m of the organizer's line and 95% within 11 m. Two earlier drafts were rejected: 6.175 km with parking and access-road detours, and 5.0821 km with the start and finish in the Nutter Center car park and the campus out-and-back on the wrong path.

This is a geographic approximation of the published 5K schematic, not a certified measurement. No split times are synthesized, and the official 25:54.51 result and 5 km nominal race distance remain unchanged.

Run `python3 scripts/reconstruct-air-force-5k-2026.py` to reproduce the GeoJSON and verify length plausibility, continuity, campus extent, the official start/finish positions and the campus out-and-back. The course is registered for overview and lazy close-zoom map loading, also shared with the Aim High Challenge through the existing member relationship. Original personal GPS reconciliation is queued for the next user-supplied annual Strava export.
