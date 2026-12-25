# Practice street coverage

Checked November 19, 2026.

The picker now covers **112 named streets** in the saved driving network (67 Woodlawn street entries and 50 Lincoln Heights entries; shared streets count once in a Both districts rotation). All 117 district/street combinations have a numbered address or a labeled street practice point.

Added **1,135 numbered addresses** from [CAGIS Countywide Addresses](https://services.arcgis.com/JyZag7oO4NteHGiq/ArcGIS/rest/services/Open_Data_Feature_Collection/FeatureServer/32), producing 2,746 numbered addresses in total. The county layer reports its address-data update as July 22, 2026. Only active, nondeleted address points in Woodlawn or Lincoln Heights were downloaded. Imported numbers must match a named driving street within 250 meters, remain in the district, and support travel both ways with the rail crossing closed.

The picker randomly orders streets before choosing an address within the selected street. Address and hospital practice share coverage counts. Counts persist across visits in the same browser and reset when the road network changes. Immediate street repeats are avoided at cycle boundaries when alternatives exist. Switching district filters keeps shared progress. Failed trip creation does not consume a street.

Villas Circle replaces the old Wayne Court and North Leggett Court labels at Villas of the Valley. The 42 county house points now match this street. The 740 landmark shares its practice arrival with the corresponding numbered address.

## Streets using practice points (24)

These points are placed on reachable road segments inside the district. Assignments explicitly say “street practice point”; no house number is invented.

| District | Mapped street |
|---|---|
| Lincoln Heights | Carey Street |
| Lincoln Heights | Carey Walk |
| Lincoln Heights | Catherine Avenue |
| Lincoln Heights | Hunter Court |
| Lincoln Heights | Magee Avenue |
| Lincoln Heights | McIntyre Street |
| Lincoln Heights | Medosh Street |
| Lincoln Heights | North Wayne Avenue |
| Lincoln Heights | Shivers Court |
| Lincoln Heights | Smith Court |
| Lincoln Heights | South Leggett Court |
| Lincoln Heights | Techview Place |
| Lincoln Heights | Vision Way |
| Woodlawn | Bellbrook Lane |
| Woodlawn | Congress Avenue |
| Woodlawn | Fieldstone Drive |
| Woodlawn | Grueninger Way |
| Woodlawn | Jones Alley |
| Woodlawn | Magee Street |
| Woodlawn | McLean Avenue |
| Woodlawn | Oak Road |
| Woodlawn | Oak Street |
| Woodlawn | Timerview Court |
| Woodlawn | Woodstock Drive |

## Source differences kept for review

The county Shivers/Hunter labels conflict with the department’s saved east-to-west correction. The saved correction is preserved; both courts use street practice points. Able and Love have usable county addresses.

Several county street names differ from the saved road names or lack a matching road in this graph. These records are excluded rather than attaching a number to a different named street:

- Lincoln Heights: MEDOSH AV — 36 source records.
- Woodlawn: WOODSTOCK RD — 34 source records.
- Woodlawn: MCLEAN ST — 21 source records.
- Lincoln Heights: MAGEE CT — 5 source records.
- Woodlawn: JONES AV — 1 source records.
- Woodlawn: TIMBERVIEW CT — 9 source records.
- Woodlawn: BROWN AV — 1 source records.
- Lincoln Heights: I-75 SB EXWY — 3 source records.

The source differences include possible suffix/spelling changes such as McLean Street versus mapped McLean Avenue, Woodstock Road versus mapped Woodstock Drive, and Timberview Court versus mapped Timerview Court. They remain unconfirmed locally. This coverage audit applies to the saved named driving network; it does not claim to include every actual street, private road, or address in the municipalities.

## Refresh and validation

Run `node scripts/fetch-practice-addresses.mjs` to refresh the public source snapshot, then `node scripts/update-practice-addresses.mjs` to enrich the current graph. Full network builds also apply the snapshot. A JSON audit is included as `addressCoverage` in `dist/practice-network.json`.

Run `npm test`. With the local server running, `node tests/district-practice-browser.mjs` checks rotation, reload persistence, fallback dispatch/pins, hospital origins, and mobile layouts.

## District Practice scenery and approach notes

The three simulator arrivals use separate stops on mapped drives. The [recreation center](https://woodlawn.recdesk.com/Community/Facility/Detail?facilityId=1) uses the front parking aisle on Woodlawn Boulevard. The National Guard stop uses the Grove Road driveway. The practice gate, vehicles and building details are illustrative. Actual emergency access requires local confirmation.

The pool assignment uses **10120 Woodlawn Boulevard** from the [public pool facility listing](https://woodlawn.recdesk.com/Community/Facility/Detail?facilityId=27). The [department contact page](https://woodlawn.recdesk.com/Community/Page?pageId=3983) lists 10151. Practice uses the north parking loop near the mapped bathhouse and two basins. The arrival camera rises to show the water.

Run `python3 scripts/build-practice-streetscape.py` with the cached OpenStreetMap tiles to refresh Springfield Pike bus stops, paved paths and parking aisles. Bench designs and landscaping are illustrative. Lincoln Heights sidewalks follow the local streets. Woodlawn uses the Pike corridor and selected mapped footways. The retail frontage near Kroger is labeled [Glenwood Crossing](https://phillipsedison.propertycapsule.com/property/output/document/view/id%3A2961/?time=1511126079%2F#page=1).

Gateway signs use approximate locations at Springfield Pike and at Shepherd Lane near Mangham Drive. The [Woodlawn plan](https://cms8.revize.com/revize/woodlawnoh/Department%20Center/ADMIN/VOW%20MASTERPLANS.pdf#page=116) and [joint Pike project](https://wyomingohio.gov/DocumentCenter/View/879/Woodlawn-Wyoming-Springfield-Pike-Improvements-PDF?bidId=#page=6) inform the corridor. The [Lincoln Heights photos](https://www.homes.com/local-guide/lincoln-heights-oh/) and [Woodlawn photos](https://www.homes.com/local-guide/woodlawn-oh/) inform the streetscape. The signs and trees are original low-resolution drawings. Their individual locations and species have not been surveyed.

## Parks, Station 96 and Glendale Place

The [county bridge announcement](https://cdnsm5-hosted.civiclive.com/UserFiles/Servers/Server_3788196/File/Government/Departments/Planning%20and%20Development/News/2017/PR-Woodlawn_Bridge_Completion_05-18-17.pdf#page=1) describes the pedestrian link from Springfield Pike to the playground, pool and recreation center. Choose **FD lot** on Springfield Pike to enter the station's side drive. The gravel aisle stops before the footbridge. The driver can turn around there. Both normal bay departure options remain available.

**Burger Municipal Park · Ballfields** uses the north lot off Woodlawn Boulevard. The [county land-use map](https://cms2.revize.com/revize/hamiltoncountyoh/Documents/Government/Departments/Planning%20and%20Development/Community%20Development/Mini%20Planning%20Grant/Woodlawn%20Action%20Plan_August%202017_PUBLIC.pdf#page=34) identifies the municipal park. [Glenwood Gardens](https://www.greatparks.org/parks/glenwood-gardens) is a separate assignment at 10397 Springfield Pike. Its Garden Loop and Wetland Loop are visible on the map. Trails, pedestrian bridges and the creek are scenery only.

On Glendale Milford Road, the **Glendale Place** sign marks the turn for 779. The landmark assignment ends at the covered drop-off on the mapped one-way drive. The nursing home wings, firehouse interiors, sign, flags, fountain, parking surfaces, landscaping and park equipment are approximate models based on the supplied photos and cached map geometry. They are practice cues, not verified emergency access instructions.

The local network refresh includes the parking aisle and drop-off. Run `node scripts/update-practice-addresses.mjs` and `python3 scripts/build-practice-streetscape.py` to regenerate the data from the saved graph and tiles. Run `npm test` and, with the local server running, `node tests/practice-parks-browser.mjs` to check the new scenes.

## Building access

The windshield combines OpenStreetMap geometry with Hamilton County [driveway polygons](https://services.arcgis.com/JyZag7oO4NteHGiq/ArcGIS/rest/services/Open_Data_Feature_Collection/FeatureServer/55), [building uses](https://services.arcgis.com/JyZag7oO4NteHGiq/ArcGIS/rest/services/Open_Data_Feature_Collection/FeatureServer/58) and [parcel classes](https://services.arcgis.com/JyZag7oO4NteHGiq/ArcGIS/rest/services/Open_Data_Feature_Collection/FeatureServer/0). The nearest suitable wall connects to pavement with a walk or driveway. Parking aisles, available lot space and the frontage guide the estimated stall layout. Doors, parked vehicles, landscaping and private access are scenery. A use code cannot confirm the current tenant or which entrance EMS should use.

Dorothy Court has ten entrances based on the supplied photos and local address points. The White Cliff assignment uses the 6 Dorothy Court pin. The park fence, field lights, turnaround and parking bays are approximations. The creek is shown only beside the station footbridge. The Springfield Pike references include [AutoZone at 10180](https://www.autozone.com/locations/oh/cincinnati/10180-springfield-pk) and [Family Dollar at 10011](https://locations.familydollar.com/oh/cincinnati/10011-springfield-pike).

After a network refresh, build the bays and campus outlines before building access. With Python, Shapely 2.1, Node and the cached OSM tiles, run the following from the project root.

```sh
python3 scripts/fetch-practice-access.py 0 55 58
node scripts/build-practice-parking.mjs
python3 scripts/build-practice-access.py
```

Keep the generated entries and access geometry together with the matching footprint extract. Small buildings use their index in that extract. Recheck the Dorothy Court and storefront overrides after changing the footprint order.

## Ambulance bays

All nine practice destinations require the bay node. Red arrows follow the local directed road network over the final 520 meters. Parking spurs without a destination or through connection are hidden. The ambulance can leave on the modeled exit or turn around on a two-way approach. Real-world entrances, gates and road layouts can change. The following evidence supports a **simulation only**. Exact stopping points, canopies and approach signs are illustrative.

| Hospital | Practice approach | Placement evidence |
| --- | --- | --- |
| Mercy Fairfield | Mack Road | [Emergency driveway loop](https://www.openstreetmap.org/way/732707440) |
| Bethesda North | Bethesda North Emergency | [Designated emergency lane](https://www.openstreetmap.org/way/35768504) |
| UCMC | Highland Avenue | [UC Health ED location](https://www.uchealth.com/en/locations/uc-medical-center-emergency-department/directions-and-parking). Ambulance door unconfirmed. |
| UC West Chester | University Drive | [Covered emergency access](https://www.openstreetmap.org/way/1241618685) |
| Good Samaritan | Clifton Avenue | [TriHealth public ED entrance](https://www.trihealth.com/locations/good-samaritan-hospital/featured-services/emergency-care/what-to-expect-at-the-er). Ambulance door unconfirmed. |
| Christ | Auburn Avenue | [Ambulance canopy](https://www.openstreetmap.org/way/1456797715) and nearby emergency drive |
| Mercy Jewish | East Galbraith Road | [Emergency driveway](https://www.openstreetmap.org/way/737739949) |
| Children's Burnet | Erkenbrecher Avenue | [Ambulance entrance](https://www.openstreetmap.org/way/1482246943) |
| Children's Liberty | Liberty One Drive | [Emergency driveway](https://www.openstreetmap.org/way/737742824) |

Run `python3 scripts/build-practice-bays.py` once on the matching base network after the address update, followed by `python3 scripts/build-practice-campuses.py`. The bay builder splits existing road edges and adds missing emergency lanes from the cached OpenStreetMap extracts. It relies on the current network's node IDs. Run `npm test` and the continuous driving and facade browser checks after regeneration.

## District elevation

The first-person view uses the [USGS 3DEP bare-earth elevation service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). The saved grid covers Woodlawn and Lincoln Heights, including all 2,746 numbered practice addresses. The game loads it locally. Outside the sampled area the surface eases to a flat plane over one kilometer, including the distant hospital scenes.

The builder requests a floating-point TIFF in meters, smooths isolated ground changes and blends the shoulders toward nearby road centerlines. It samples an 8 m grid on the scene's east and north axes and stores decimeter differences. Grid spacing and storage precision do not imply survey accuracy. The map shows about 10 m of rise west on Dorothy Court from Mangham Drive to the turnaround and 20 m north on Mangham from Dorothy to the crest.

Bare-earth data can follow creek beds or lower roads under bridges. The model interpolates short creek spans and estimates the upper level at three I-75 crossings from the approaches. It keeps the Glendale Milford railroad deck level above the road cut. The simulated heights and clearances are for visual practice only.

To regenerate after updating the road network, run `python3 scripts/build-practice-terrain.py` with NumPy and Pillow installed. Supply a previously saved TIFF as the first argument to rebuild offline. The script writes `dist/practice-heights.js`. Run `node --test tests/practice-terrain.test.mjs` to check coverage, grade direction, continuity, crest visibility and bridge levels.
