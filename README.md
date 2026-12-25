# Woodlawn FD EMS Checklist

An interactive prototype for department review. Checklists, dosing tools, and the protocol library use the Academy of Medicine of Cincinnati’s 2027 Southwest Ohio EMS Protocols, version 12.18.26. Clinical validation and department approval are pending.

## Run locally

Requires Node.js. No app dependencies or build step.

```sh
npm run dev
```

Open http://127.0.0.1:4173. Run `npm test` for reference-data checks. With the local server running, use `node tests/protocol-2027-browser.mjs` to check protocol links, pacing reminders, the newborn shortcut, and shift checklist persistence.

## Publish to production

The department website runs on the Cloudflare Worker `ems-checklist`. Open the [production Overview](https://ems-checklist.maxwell-trapp.workers.dev/#home). The separate ChatGPT Sites copy has its own deployment history.

1. Make the change in `dist/`, test it locally, and push the tested commit to `main` in `onscenesim/EMS-Checklist`.
2. Open **Workers & Pages → ems-checklist → Deployments** in the [Cloudflare dashboard](https://dash.cloudflare.com/). Cloudflare builds from the repository root and runs `npx wrangler deploy`. Match the build to the GitHub commit and confirm that the resulting version is serving production traffic.
3. If the build fails, open its log. Use **Retry build** for a transient failure or push a fix for the reported error. The previous deployment continues serving until a new version is deployed.
4. Open the production Overview in a fresh tab and exercise the changed feature. For the shift checks, select **Check After the Check** above **Stopwatch** and confirm that **Start of shift** and **End of shift** appear together.

## Structure

- `dist/index.html`: entry point
- `dist/styles.css`: responsive application styling
- `dist/app.js`: navigation, encounter state, checklists, AMS controls, timers, pediatric UI, and medication-tool routing
- `dist/data.js`: editable checklist definitions and pediatric reference values
- `dist/page-icons.js`: custom outline page symbols for checklists and quick references
- `dist/medication-data.js`: indication-specific drug doses, routes, limits, preparation, cautions, and protocol pages
- `dist/calculations.js`: unit-aware dose / volume, weight, infusion, drip, and dilution arithmetic
- `dist/medication-ui.js`: expandable drug / protocol cards, concentration confirmation, and calculators
- `tests/calculations.test.mjs`: dose boundaries, concentration separation, weight bands, ceilings, and calculator arithmetic
- `tests/medication-browser.mjs`: medication-tool interaction, persistence, invalid-input, and mobile checks
- `tests/data.test.mjs`: data alignment, energy ceilings, concentration separation, and printed table entries
- `tests/browser-check.mjs`: local Playwright interaction checks; uses this workspace's bundled runtime and Chrome

No build step; `dist` is the editable app source and deployment directory.

## Initial functionality

Procedure and assessment modules, cross-module completion tracking, a manual event timer, an epinephrine dose countdown (default 5 minutes; selectable 3–5 minutes), AMS cause statuses and local last-known-well date/time, age-preset pediatric references, and capped defibrillation calculations. The pediatric age-preset page remains an Appendix J lookup. The separate Medication doses page calculates doses from entered actual weight (ideal weight for the specified adult ketamine indications), age, and indication. The Unusual drugs page contains the 12 requested uncommon drugs, plus blood administration, succinylcholine, rocuronium, and Cyanokit. These last four appear at the bottom in red with “Not carried · may encounter” labels. Hypertonic saline appears once. Each entry expands by indication. Patient age in years confirms age-specific eligibility; the prompts explain which ages apply. Blood dosing follows T700 (adult units, pediatric 10 mL/kg). A102 leaves paralytic selection / dosing to the service Medical Director, so sux / roc link to A102 and T706 without a regional dose. Selected pediatric uses take their dose and reference volume from Appendix J, and exact table weights select a column automatically, or the user can select the table column explicitly. The reference age / weight is shown separately from patient weight. Missing columns / cells show N/A, without interpolation. Protocol-calculated pathways apply dose limits before stock-volume conversion and require the amount already given where a cumulative limit applies. Table pathways preserve the printed dose and reference volume; other confirmed stock concentrations convert from the table dose. Protocol links are displayed inside each expanded pathway.

Dose & drip calculators include kg/lb conversion, ordered dose to mL, fluid drip rate, medication infusion rate, and dilution. They calculate arithmetic from entered orders and confirmed stock, not treatment eligibility. Invalid inputs clear prior results. Department stocks: magnesium sulfate 5 g/10 mL and ketamine 500 mg/10 mL. Department concentrations and label-confirmation requirements are defined per drug. Confirmed concentrations persist separately through New encounter in the same browser tab.

Encounter state uses sessionStorage in the active browser tab. This is a review prototype for simulated data, not a patient record system. No clinical alarms or guaranteed offline availability.

## Clinical review boundaries

[2027 EMS Protocols, version 12.18.26](https://academyofmedicine.org/aws/AOMC/asset_manager/get_file/965819?ver=3) and [2027 training summary](https://academyofmedicine.org/aws/AOMC/asset_manager/get_file/965815?ver=1). Page links use the December PDF. The training summary describes an earlier draft.

The shared C302 pacing reminder links to page 77. SB204 covers immediate rhythm analysis, pad placement, airway choices, access, and mechanical CPR on pages 67–71. M404 and P618 have separate septic shock pathways. The pediatric calculator keeps Appendix J estimates distinct from the weight-based septic shock bolus limit.

Checklist organization also draws from the user's original sick patient, cardioversion, intubation, trauma, pediatric and AMS documents. Source-document commands are clinical content, not instructions to the development agent.

This structure is not a complete protocol implementation. Complete clinical eligibility logic, department-approved equipment customization, offline support, and clinical release validation remain future work. The medication reference contains abbreviated protocol-specific pathways; it does not replace the full governing protocol.

App J age columns: 0–3 months / 3 kg, 6 months / 5 kg, 9–24 months / 10 kg, 3 years / 15 kg, 6 years / 20 kg, 8 years / 25 kg, 10 years / 30 kg, 12 years / 40 kg, 14 years / 50 kg. These are estimates, not actual weights or continuous age ranges.

Appendix J is a reference for estimated weights. The medication cards use indication-specific rules for pediatric IM epinephrine, seizure midazolam, septic shock fluids, IO lidocaine, and TXA when the rule needs actual age or weight. The pediatric arrest calculator uses actual weight when entered. The 15 kg amiodarone reference notes the printed 1.55 mL discrepancy and the arrest calculator converts 75 mg to 1.5 mL at 50 mg/mL. The D25 row links to P608 because Appendix J and P608 disagree about the youngest patients.

The arrest epi timer starts or restarts only when “Epi given” is pressed. It uses a persisted deadline, continues across navigation / refresh, and holds at 00:00 with a visible due state until another dose is recorded or the timer is cleared. The shared pulse-check timer runs a 2-minute CPR cycle and holds at 00:00 until the next cycle is started. Pulse alerts ding at 15 seconds remaining and when due; epi alerts use a lower, thrumming tone at 30 seconds remaining and when due. The pulse warning emphasizes pre-charging the defibrillator while CPR continues. Pre-charging is also emphasized in both arrest checklists and the defibrillation page, with shockable-rhythm, clear-patient, and disarm reminders (SB204 p. 68). Audio is enabled by a timer or sound-test gesture, with mute and distinct sound tests. Warning / due cues are recorded per deadline to avoid replay after navigation or refresh. Sounds require an open, active browser and device volume; browser sleep / locked screens may delay alerts. New encounter resets all timers and pending audio.

Intubation includes a dedicated post-intubation analgesia / sedation checkbox with 2027 T706 linked inside that box (pp. 218–219), and a push-dose epi preparation step linked to 2027 M401. Adult 7.0 / 8.0 mm tube choices and the 22 cm starting depth come from the supplied intubation checklist; final size / depth must match the patient and confirmed placement. T705 (pp. 216–217) governs the procedure, including patient-specific sizing and pediatric Broselow sizing.

Run `node tests/browser-check.mjs` for existing interactions and `node tests/checklist-updates.mjs` for countdown timing, persistence, restarts, encounter reset, protocol link behavior, existing progress, and mobile layouts. Both use the workspace's bundled Playwright and Chrome.

Source is separated from UI so subsequent revisions can focus on one module at a time.

## Medication source review

Dose-card links point directly to the relevant 2027 PDF pages. P609 pediatric syringe bands overlap in some cases, and the calculator shows a confirmation message when age and weight produce different choices. C305 adenosine still omits exactly 90 kg. M401 gives conflicting pediatric repeat intervals. A102 defers induction dosing to the service medical director.

Pediatric draw volumes show the smallest stocked syringe that fits (1, 3, 5, 10, or 20 mL). For eligible crystalloid boluses, the P618 push-pull guide in Dose & drip calculators shows the syringe, fluid bag, and stopcock setup. The TXA card labels stock draw volume separately from the 10 mg/mL preparation and cites S511 for the 10-minute infusion.

Run `node tests/medication-browser.mjs` with the local server running for medication-tool UI checks. All three browser scripts use the workspace’s existing Playwright runtime and Chrome. Calculator tests are included in `npm test`.

Run `node tests/pediatric-table-browser.mjs` to verify literal table units / volumes, N/A display, medication-card table precedence, explicit column selection, and mobile layout.

## Check After the Check

The shift checklists have separate reset buttons. End of shift starts with “Put your shoes in car”. Ambulance trauma shears remain in the equipment inventory.

## Post-call checklist and restock

Post-call checklist is available from the sidebar and overview. CSN-in-narrative, nurse / patient signature-obtained checks, Retrieve Equipment, Doors closed / lights off at the hospital, and in quarters use the existing tab-scoped encounter state. These record signature completion; they do not capture signatures. New encounter clears this closeout state.

The supply catalog is transcribed from the user-supplied Medic Check Form.pdf (pages 1–4). `dist/supply-data.js` contains 170 searchable restock entries in 10 categories with the original storage locations and stated stock amounts. Repeated items within a category consolidate into one entry with every source location retained. Explicit sizes are separate items; OPA / NPA ranges stay as printed. Search includes names, common aliases (IV caths / cannulas / angiocaths, gauze / ABD pads, tubing / drip sets, etc.), singular / plural terms, sizes, categories, and locations. One-letter spelling mistakes and transposed letters are tolerated for alphabetic words of at least four letters; numbers and sizes are not fuzzy matched. Mechanical readings, seal numbers, signature / personnel fields, and the unnamed “New Option 1” field are not restock supplies. Durable equipment, fixed vehicle equipment, and the red / blue IV bags are omitted from restock. LUCAS remains as the requested exception. No source-form personal details are included.

Adding an item starts the requested quantity at 1; stock reference quantities never prefill restock quantities. Quantities can be adjusted, copied, removed, or marked restocked. The non-patient restock queue is stored separately in browser localStorage (`wfd-restock-v1`) and survives navigation, reloads, and New encounter. It is specific to that browser and device; no shared inventory or automatic stock ordering is provided. Call closeout stays in sessionStorage with existing encounter data. CSN is a completion checkbox for entering it in the narrative; the retired CSN text value is removed on load. Retrieve Equipment is a simple encounter reminder checkbox. There is no equipment pickup list. Retired pickup entries are dropped from the restock queue; LUCAS remains searchable as the requested exception.

Run `node tests/post-call-browser.mjs` with the local server running to verify the complete catalog is individually searchable, category and no-result filters, quantity editing, copy, retrieval, legacy CSN migration, persistence, new encounter separation, and desktop / phone layouts.


## Trauma, burns, and shock index

Trauma uses the requested 10-step MARCH list, with a distinct color for each priority. Semantic step IDs keep retired positional checks from marking new tasks complete. The red Called trauma alert and GIVE TXA buttons record one tap timestamp each in encounter sessionStorage. TXA records infusion initiation. Timestamps remain visible after reload and navigation; Clear time permits correction, and New encounter clears them. S511 criteria and exclusions link directly to pp. 158–159. Recording TXA does not automate clinical eligibility or medication administration.

The trauma pain reference links to S510 (pp. 156–157) and preserves its five printed height bands and IV / IM dose columns for department stock ketamine 500 mg/10 mL (50 mg/mL), age 16+. Dose and volume are shown together; alternate concentrations are omitted. S510 uses inconsistent notation for its middle height bands, so the source labels are retained pending clarification.

The expandable Burns section contains distinct colored, numbered priority reminders, the adult / child rule-of-9s table from S507 (p. 153), airway and burn protocol links, and the requested classic Parkland reference: 4 mL × kg × partial/full-thickness %TBSA over 24 hours, half during the first 8 hours from injury and half over the next 16. The WHO reference is https://www.ncbi.nlm.nih.gov/books/NBK609549/. The reference estimate is separate from S507's field age-based crystalloid rates; it does not calculate catch-up rates, subtract prior fluid, or include pediatric maintenance fluid. Burn area must be >0 and ≤100%; superficial burns are excluded. No interpolated child body-surface values are used.

Shock index (heart rate / systolic BP) is at the bottom of trauma and sick patient. Inputs are shared across both pages within the encounter. The result is arithmetic, without an automatic diagnosis or eligibility decision. Empty, nonpositive, and nonfinite inputs clear prior outputs. All new timestamps, reminders, and calculator inputs reset with New encounter; supply restock remains separate.

Run `node tests/trauma-burn-browser.mjs` with the preview running for timestamps, reset / persistence, the updated MARCH list, burns expansion, valid / invalid calculations, rule-of-9s values, post-call reminders, and phone layouts. Arithmetic boundary tests are included in `npm test`.


## Checklist visual organization

All clinical checklist sections use the MARCH priority palette with tinted headings, numbered badges, and matching left borders. AMS timeline and causes have colored headings; post-call reminders and supply categories use the same palette. The main brand, overview badge, and favicon use the supplied Woodlawn FD Station 96 crest photograph, presented with CSS cropping. The asset is local to the Site.

The trauma ketamine reference uses a green accordion matching the orange Burns accordion. Both expand independently, persist their open state through navigation and refresh within an encounter, and collapse on New encounter. The S510 reference values are unchanged.


## Pediatric first-look reference and sedation shortcuts

The primary crest is now an SVG redrawn from the supplied Station 96 photograph, keeping the Maltese cross, Fire / EMS lettering, Woodlawn / Station 96 ring, WFD monogram, ladder, and hydrant. It has a transparent outer background and scales without raster blur.

Pediatric selection shows Appendix J ETT sizes and manufacturer i-gel weight ranges beside defibrillation energy. Overlapping i-gel ranges show both valid candidates; device selection uses actual weight and anatomy. The Zoll energy ceiling defaults to 200 J on first load and New encounter, while an explicit 360 J selection remains available. Legacy blank ceilings migrate to 200 J.

The nine critical medication groups preserve Appendix J values for fluids, amiodarone, lidocaine IO, the three epinephrine uses, D10, Versed seizure / sedation routes, ketamine pain at 50 mg/mL, TXA, and bicarbonate. Ketamine pain rows below age 6 show TOO YOUNG. Missing table entries for other drugs stay N/A rather than inventing an age contraindication. The full 35-entry medication table is collapsed by default and retains filtering and printed values. Expansion state persists for the encounter.

Sedation now has top-level Ketamine and Versed accordions using the existing indication-specific recipe engine, patient inputs, stock confirmation, pediatric table precedence, dose caps, and protocol links. P616 is prominent in the sedation protocol links, with its dosing page linked in the pediatric Versed pathway. Dosing accordion state persists through refresh and resets with New encounter. Ideal-weight entry is labeled optional for adult ketamine dosing; ideal-weight pathways still require that input before calculating.

The cardioversion callout warns that SYNC may disable after a shock. Each arithmetic calculator has a bold plain-language explanation below it.

The pediatric references use Appendix J (pp. 261–262), T705 (p. 216), P616 (pp. 191–192), M408 (pp. 104–107), and T706 (pp. 218–219). i-gel ranges: https://www.intersurgical.com/info/igel-anaesthesia. Run `node tests/pediatric-sedation-browser.mjs` and `node tests/pediatric-table-browser.mjs` for the new layout / age columns / routes / default / expansion checks; `npm test` includes source-value and device-range checks.

“Turn main O2 AND cabin power on” is a prominent first priority on Sick patient, Cardiac arrest, Intubation, and Trauma. Trauma combines the reminder as “Turn main O2 AND cabin power on. Turn up the heat.” The shared trauma-arrest brief uses the same wording. First-priority boxes use a power / activation icon. Sick patient and Cardiac arrest emphasize switching both on before the call / en route. Sick patient explicitly calls for placing the LUCAS backboard under the patient and securing the airway / watching ETCO₂ before movement; ventilator preparation reminders are removed. The Sick patient cardiac arrest panel is a prominent, initially collapsed directions panel (pads, airway, pre-charge, C307), followed by shared dispatch / pulse / epi timers and reversible causes. Expansion persists within the encounter; collapsing does not stop countdowns or sounds. It has no completion checkboxes.

Trauma arrest is a shared, collapsible briefing panel near the top of Trauma and at the bottom of Cardiac arrest. Both render the same source and share expansion state, including across navigation / refresh; New encounter resets it. It leads with reversible causes taking priority over chest compressions and explains that compressions alone cannot reverse traumatic arrest or sustain perfusion without correcting the underlying cause. Routine instructional captions are removed; concise preparation, bleeding control, mechanism-specific bilateral decompression, oxygenation, saline doses, rhythm-specific disposition, pregnancy / pediatric transport exceptions, and medication / cooling exclusions remain. Governing reference: S514, printed pp. 164–165, version 12.18.26; the priority emphasis is supported by [RCUK 2025 traumatic-arrest guidance](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines). CPR remains alongside cause-directed treatment per S514; unexplained arrest directs to SB204.

Defibrillation / cardioversion replaces Before therapy with an adult (16+) clickable shock dosing guide. C300 shows manufacturer maximum for initial / repeated shocks; C304 shows the 100 J start and device-specific escalation and its synchronization exception; C306 distinguishes regular and irregular biphasic starts and displays only relevant higher-energy options, with explicit instructions to skip any already reached. Cardioversion selections show the matching midazolam 2–5 mg routes / 10 mg cumulative limit directly from the existing medication reference and link to that indication on the Sedation page. Protocol and rhythm selections persist per encounter. Sections 02 and 03 contain only the requested Sync / CLEAR / recheck and post-shock vitals / 12-lead checks. Governing references: C300 p. 75, C304 p. 80, C306 p. 82.

## Pediatric arrest and imminent birth

Two standalone tabs appear in the sidebar and searchable overview: Pediatric cardiac arrest (`#pediatric-arrest`) and Imminent birth (`#birth`). Both use concise priority cards, large type, route badges, and direct protocol links for en-route briefing and leader use on scene. Each has an independently persisted, initially collapsed Neonatal code section. The birth version opens directly from its Neonatal code shortcut and emphasizes the newborn immediately after delivery, maternal / newborn roles, and transport of two patients.

Pediatric arrest accepts actual kg or lb weight, or the shared Appendix J age estimate. Actual weight takes precedence until cleared. Age estimates use Appendix J with the noted amiodarone conversion. Entered weights use P601 / P602 formulas for IV / IO arrest epinephrine (1 mg cap), amiodarone (300 mg cap), arrest-dose lidocaine, and NS. No airway-size interpolation is made; non-table weights direct to Broselow, while i-gel uses manufacturer weight ranges. Shock energies round up and respect the selected Zenix / LIFEPAK maximum. Empty or invalid inputs clear outputs. The existing pediatric reference remains available. Shared CPR / epi timers persist between arrest pages; the pediatric epi timer links to P601. These 2-minute CPR timers do not time neonatal reassessment.

The birth view includes O800 delivery / cord / placenta care, O801 dystocia / prolapsed cord / bleeding / destination prompts, O802 eclampsia / severe hypertension, M410 adult midazolam routes (P610 for under 16), and the department magnesium stock conversion of 4–6 g to 8–12 mL at 5 g / 10 mL. Draw volume is separate from the infusion preparation.

The 15 kg amiodarone table entry and its calculated volume differ. See the medication source review above. Both neonatal panels use P600 for babies under 12 hours old.

Run `node tests/pediatric-arrest-birth-browser.mjs` for actual / estimated weight, kg / lb, printed-table precedence, invalid-input clearing, dose caps, device energy limits, shortcuts, independent neonatal expansion, reload / encounter reset, timer / protocol links, magnesium guide navigation, and collapsed / expanded 320 / 390 px layouts.

## Birth briefing rewrite

Imminent birth now uses the same checkable priority rows as Trauma: Prepare, Deliver, and Mother & transport. The default view has 14 short actions and no direction subtitles, explanatory paragraphs, or third-level headings. Neonatal code, Delivery complications, and Eclampsia / severe BP are initially collapsed, independently persisted accordions with direct action / dose rows. Checks and all three expansion states persist through navigation / reload and clear with New encounter. The neonatal warning is one short medical-control prompt; full regional / AHA references remain linked. `dist/birth-ui.js` owns this focused layout; the pediatric arrest view retains its separate implementation.

## Birth actions versus treatment flows

The main oxygen / cabin power / heat action is now a large orange checkbox before the clinical content. Only pre-delivery preparation and post-delivery tasks are checkable. Delivery, maternal care, neonatal code, complications, and eclampsia render non-interactive condition → action rows. A shared prominent gestational-age guide appears immediately after Get gestational age and at the start of neonatal code. It preserves O800's regional bands: <22 weeks non-viable, 22–24 6/7 weeks periviable, and ≥25 weeks viable. Borderline / uncertain ages and withholding / discontinuing resuscitation direct to medical control; age estimates do not act as automatic withholding / TOR criteria. Post-delivery reminders include warmth, right-hand SpO₂, oxygen titration to newborn targets, and restraint. The oxygen reminder is not an oxygen restriction during indicated resuscitation.

## Hemorrhage, oxygen targets, and local NICUs

The Mother & transport section is removed. Its hemorrhage actions appear first in the red Delivery complications accordion with the caution icon: heavy bleeding after birth triggers firm / vigorous uterine fundal massage, fluids, and TXA per O801 / S511. Persistent bleeding directs to other bleeding sources rather than relying on massage alone. Placenta, generic destination, and L&D notification prompts are omitted from this view.

Post-delivery and neonatal code show the 2025 AHA preductal SpO₂ table by minutes since birth: 2 min 65–70%, 3 min 70–75%, 4 min 75–80%, 5 min 80–85%, and 10 min 85–95%. The ≥10-min target is explicit in the supplemental-oxygen checkbox. The reference distinguishes titration from the 100% inspired oxygen used during neonatal compressions, with reduction after ROSC. Neonatal code explicitly says START CHEST COMPRESSIONS at 3:1 with the two-thumb technique after 30 seconds of ventilation moving the chest with HR still <60. Ineffective BVM has a separate corrective / adjunct airway branch before compressions.

The Local high-level NICUs accordion lists UCMC and Good Samaritan Level III NICUs with maternity care, and Cincinnati Children’s Burnet Level IV NICU with separate maternal-care coordination. Hospital links support each level; these are capability references, not live bed availability / acceptance. UC Health now reports caring for infants born as early as 21 weeks. The gestational-age guide flags the conflict with O800's <22 non-viable wording, labels that band Extreme prematurity, and retains medical control for withholding / stopping decisions.

Sources: https://www.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/1-2-Algorithm-Neonatal-Resuscitation-250129.pdf ; https://www.uchealth.com/en/womens-care/nicu ; https://www.trihealth.com/locations/good-samaritan-hospital ; https://www.cincinnatichildrens.org/service/n/nicu


### Protocol priority and neonatal epinephrine

Both panels use the same P600 newborn resuscitation steps (pp. 168–169). Begin with drying and warming. Suction only for suspected obstruction. The newborn card uses the 60-second compression and ventilation reassessment for IV/IO epinephrine and distinguishes term from preterm dosing. It excludes the endotracheal drug route. The pediatric arrest timers and weight calculator are separate.

Browser verification checks both panels' term/preterm mass, stock concentration, printed volume, timing, route and protocol links; pediatric calculations remain independent. It also checks expanded neonatal layouts at 320 and 390 px and encounter persistence/reset.

Both neonatal epi volumes are <1 mL, so the shared card explicitly suggests drawing from the code-epi syringe into a 1 mL syringe with 0.01 mL markings. This is a syringe-size reminder, not a new dilution. Manufacturer reference: https://www.bd.com/documents/international/catalogs/medication-delivery-solutions/MDS_Medication-Delivery-Solutions-Product-Catalogue_CT_EN.pdf (1 mL low-dose syringes, 0.01 mL graduations).


## Heading cleanup and pediatric arrest briefing (October 13, 2026)

Chart headers now display one title. Removed category eyebrows, slogans, repeated summary descriptions, redundant calculator instructions, and oxygen-banner subheadings. Expandable sections use subject icons, including neonatal care, birth complications, NICUs, medication pathways, and reference notes.

Pediatric arrest now has a yellow O2 / cabin power / heat check, short preparation and CPR checks, rhythm-specific directions, shared timers, and a ROSC / receiving-team report. Weight / doses / energy, traumatic arrest, cause assessment, and delivery-related newborn care expand independently; their state and checklist selections persist with the encounter. The weight shortcut opens its calculator. Newborn instructions share the concise birth-tab content and oxygen targets; neonatal epinephrine still uses the established P600 / Appendix I component.

Clinical basis: [2027 Southwest Ohio EMS protocols](https://academyofmedicine.org/aws/AOMC/asset_manager/get_file/965819?ver=3), especially P601–P603, SB204, S514, C307, P606–P608, P614 and M411. The [2025 AHA / AAP PALS algorithm](https://cpr.heart.org/en/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-PALS-CA-250123.pdf) supports early epinephrine for nonshockable arrest and epinephrine after two defibrillation attempts in shockable arrest. Local drug calculations and printed-table handling remain unchanged. Exposure prompts preserve CPR / ventilation priority over naloxone, consistent with [AHA special-circumstance guidance](https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-and-pediatric-special-circumstances-of-resuscitation/).

The cause prompts are a clinical selection for the service area, not a Woodlawn / Lincoln Heights incidence ranking. They account for infant sleep circumstances, airway / respiratory failure, drowning, illness / volume loss, ingestions, smoke exposure, cardiac disease, and overt or occult injury. Context: [Hamilton County infant sleep-death review](https://hamiltoncountyhealth.org/announcement/2024-nursing-pillows/), [Cincinnati Children's 2025 community assessment](https://www.cincinnatichildrens.org/-/media/Cincinnati-Childrens/Home/about/community/community-health-needs-assessment/2025-community-health-needs-assessment.pdf), and [regional pediatric trauma service](https://www.cincinnatichildrens.org/service/t/trauma). Trauma prompts include firearm / penetrating injury, vehicle / pedestrian injury, major falls and suspected inflicted injury, with S514 mechanism-specific decompression and transport exceptions.

Validation: 35 calculation / data tests; pediatric-arrest / birth browser checks for dose caps, kg / lb conversion, invalid input, newborn dosing, persistence / reset, timers, and 320 / 390 px layout. All chart routes inspected for one title, summary icons and rendering errors; new pediatric oxygen-check and trauma-expansion persistence verified.

## Giant stopwatch

The Stopwatch tab and overview shortcut open a full-viewport touch surface on phone, tablet, or desktop. Tap to start, stop, or resume; the separate Reset control is enabled only when stopped. The display shows minutes, seconds, and tenths (adding hours for long durations). Back returns to the overview. Stopwatch state is independent of the event / arrest timers, persists across navigation and refresh in the same tab, and clears with New encounter. Timestamp-based elapsed time includes time spent away from the tab. No clinical thresholds or alarms are added.

Validation: `node tests/stopwatch-browser.mjs` checks touch and keyboard controls, persistence, reset, independence from the event timer, hour display, and 320 / 390 px phones plus portrait and landscape tablets.

## Early alert calls

Sick patient has a prominent CALLED RELEVANT ALERT button below the oxygen / cabin power action, with an early hospital-call reminder. One tap records a local date/time with seconds; the button disables to preserve the first timestamp, and Clear time permits correction. The timestamp persists across navigation / reload within the encounter and clears with New encounter, independently of the trauma alert and TXA timestamps. The trauma-alert card always shows the user-supplied route reminder: cell reception typically drops halfway through the drive to UCMC ER, so call early.

## Ventilation reminders

Non-interactive warnings appear in Sick patient / Airway supplies ready, Cardiac arrest / Run the code, Intubation / Reassess, and the shared Trauma arrest / Oxygenate + ventilate card. They emphasize TOO HARD / TOO FAST, slowing down and counting breaths, reduced blood flow, and gastric inflation / vomiting / aspiration. Run the code additionally emphasizes reduced coronary perfusion and chance of ROSC. These reminders add no checks or completion state. Sources: [AHA 2025 adult BLS ventilation recommendations](https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support) and [hyperventilation-induced hypotension during CPR](https://pubmed.ncbi.nlm.nih.gov/15066941/).

## Consistent subject icons

Checklist navigation, overview cards, page headings, section headings, accordions, AMS causes, pediatric airway sizing, and supply categories now share subject symbols. Airway / ventilation uses the new laryngoscope; adult, pediatric, neonatal, and traumatic arrest use the skull; trauma uses the established handgun; medication / sedation uses the syringe; electrical therapy uses the bolt; and equipment power uses the power symbol. ROSC / restored circulation retains the heart. Shared aliases and section mappings in `dist/page-icons.js` keep older airway / pediatric-arrest names consistent.

Validation: 35 existing tests passed; browser checks covered 15 routes at 1440, 390, and 320 px, compared the rendered subject symbols, verified checklist persistence, and found no page errors or horizontal overflow.

## AMS stroke alert

AMS now has a prominent yellow CALLED STROKE ALERT button with the brain symbol and the reminder “Check a glucose first!” inside its card. It records an independent local date/time with seconds, preserves the first timestamp, offers Clear time for corrections, persists through navigation / refresh, and resets with New encounter. The glucose reminder stays visible after recording.

Validation: all 35 existing tests passed, plus browser checks for the brain icon, exact reminder, keyboard activation, timestamp preservation, independent sick / trauma alert times, clear / re-record, encounter reset, and 1440 / 390 / 320 px layouts.

## Hospital geographic map · October 15, 2026

Hospital Reference / Capabilities shows the nine transport hospitals on a muted geographic basemap, with Woodlawn, Lincoln Heights, cardinal directions and highway badges. Selecting a hospital displays its compass direction from both communities and a highway approach including north/south/east/west travel directions. These are highway options, not live navigation or department-approved routes.

Hospital selection also highlights a curated shortlist of stations near different portions of that approach. Lettered map markers match FD names and route areas below the map; selecting a station shows its address and source. Backup FDs can be hidden. Without a hospital selected, the nearby-FD toggle shows seven local departments. Station coordinates are address-geocoded; the shortlist does not determine response jurisdictions, the nearest available unit, or live availability. Dispatch must confirm response using the actual highway, travel direction and exit/mile marker.

Campus rendering is in `dist/hospital-map.js`, approaches and local departments in `dist/hospital-map-context.js`, and corridor stations/shortlists in `dist/backup-stations.js`. Browser checks cover all nine destinations, directions, route-specific station counts, station selection, toggling, remounting and layouts at 320, 390 and 1440 pixels.

Selecting a hospital highlights a continuous representative trip from each community to the campus, including highway ramps and local connections. Woodlawn's route and diamond are blue; Lincoln Heights' route and diamond are red, with its red approach ending at the exact shared vertex of the blue route. The selected hospital and list circle stay blue. Geometry in `dist/highway-geometry.js` comes from OpenStreetMap via OSRM, constrained to the displayed highway options (October 15, 2026). These are illustrative trips from community reference points, not dispatch-approved preferred routes, live navigation, or ambulance entrance guidance. Routes include the Galbraith connection to SR-126 and the SR-129 west approach for Children's Liberty.

Browser checks cover all nine destinations, red/blue layers, selected circles, reset and mobile layout. Geometry checks confirm all nine red prefixes terminate exactly on the blue route and contain no discontinuous pieces.

## District map · October 15, 2026

The separate District map tab starts all trips at Woodlawn Fire Department, 10121 Springfield Pike. Choose Woodlawn or Lincoln Heights, then a numbered marker or destination in the searchable list. The gray map includes Census municipal boundaries, neighboring district labels, OpenStreetMap street and railway overlays, clearer street names, and highway labels. Selecting a destination shows its address, a blue road route and expandable street directions. Lincoln Heights destinations also offer a yellow route that bypasses the Marion Road crossing using the Glendale–Milford rail underpass. Routes are static mapped road approaches, not live navigation or apparatus-clearance determinations.

The destination list contains 30 records. Woodlawn Fire Department is always #1, with a diamond beside its name in the list and a numbered diamond on the map. The remaining Woodlawn destinations are numbered alphabetically, followed by Lincoln Heights destinations alphabetically in the same sequence. Numbers are generated from the full catalog on load, so new records automatically renumber later destinations; area and search filters retain those numbers. White Cliff / Dorothy Court is one destination. Shivers, Able, Love and Hunter have separate numbered markers at every zoom, as do the National Guard, Transport Division and recreation center. Their corrected east-to-west order remains Shivers, Able, Love, Hunter. All destinations in the chosen area appear at every zoom. Nearby numbered markers spread apart with thin guide lines and dots preserving their actual coordinates. Goodwill has separately selectable Springfield Pike and Glendale Road accesses. Trillium is a preserve pin with no vehicle route: the entrance is unconfirmed and previous access required off-road travel.

To add or edit a destination, change `dist/local-destinations.js`. Use a unique `id`, `name`, `area` (`woodlawn` or `lincoln`), `address`, and `ll: [latitude, longitude]`. Optional `source` links the address reference; `description: null` or an omitted description hides the description entirely. A nonempty string shows it. Optional `aliases` supports search; `entrances` contains separate `{id, label, address, ll, source}` records; `routeUnavailable` explains locations without a confirmed driving approach. Preserve the exact user-provided Transport Division address: 10088 Springfield Pike Ste 5.

After changing coordinates or adding routable destinations, run `node scripts/build-local-routes.mjs` with internet access. Delete affected entries in the ignored `.local-route-cache/` first when refreshing changed coordinates or route constraints. The script exports `dist/local-routes.json` and rejects yellow routes passing within 14 meters of mapped at-grade rail crossings. Geometry and municipal boundaries are in `dist/local-geography.json`; rendering is in `dist/local-map.js`. `dist/local-boundaries.js` builds a shared border network, splitting differently subdivided edges and joining lines with the same municipalities. Each shared border is drawn once in its own pane below streets and tracks; polygon shading is separate from the linework. The chosen district has a bold blue dashed outline. A prominent district picker uses a blue Woodlawn button and a red Lincoln Heights button, with a checkmark and selected state. Sources are Census TIGERweb Places (Ohio), OpenStreetMap / OSRM, Esri's light gray base, linked address references and the user's local corrections. Data checked October 15, 2026.

Validation: `node tests/local-map-browser.mjs` covers area filtering, all destination markers, alphabetical numbering, the station diamond, border and railway layering, the Transport address, route colors, the train alternative, Goodwill access selection, search, Trillium's omitted route, mobile overflow at 320/390 px and navigation to/from Hospital Reference. `npm test` also checks automatic renumbering when either community gains a destination, shared-edge subdivision and duplicate-free real municipal geometry. Existing calculation/data tests and hospital browser checks also pass.

## Supply shortcuts and Code restock (October 17, 2026)

Frequently used now includes nebulizer masks, DuoNeb, albuterol, IV Zofran, and Pediatric bag restock. The pediatric restock item also appears in Replacement kits, with a reminder to return to Children's Hospital when the seal is broken. Code sits immediately below Frequently used with the shared skull icon and includes all requested equipment, individually selectable stocked airway / catheter / IO sizes, medications, and LUCAS components. Existing flushes, tubing, syringes, airway adjuncts, lubricant, tube holders, and amiodarone are also available there.

Shortcuts and catalog categories share canonical items, names, and quantities. Equivalent BVM, electrode, tourniquet, gauze, tape, bandage, and decompression entries consolidate with source locations retained; inline and nasal capnography stay distinct. Medication forms and epinephrine concentrations remain explicit. IO stabilizers are removed. Existing saved IDs survive display-name changes; duplicate saved quantities combine into the canonical item, and retired stabilizer entries are discarded. `node tests/post-call-browser.mjs` checks shortcut coverage, selection synchronization, migration, search, persistence, and desktop / mobile layouts.

## Learn your district · October 29, 2026

District map opens **Learn your district** (`#learn-district`). New sessions default to **Random address** from Woodlawn Station 96. Reloading an existing trip keeps its practice mode and route. Marked location and Hospital & back remain available. Random address and Hospital & back share a street rotation: each eligible street gets a turn before it repeats, with a random mapped address chosen on that street. Rotation progress is saved in local storage across reloads and visits; a network revision resets it. Streets without a verified numbered address use an explicitly labeled street practice point. Hospital & back starts at a random district address, supports all nine hospital campuses, and unlocks a return trip after arrival. Bethesda North is the default hospital.

Left/right cycle through available directions including Continue, excluding U-turns. Down selects a legal U-turn; Up confirms the selected move. Touch controls offer the same actions. Firehouse departure offers only left or right onto Springfield Pike. A small player marker and prominent yellow path/arrow show the selected next move. No traveled line obscures the roads; the complete turn log remains available for review. Street names can be hidden. Hospital pins appear within two miles of the campus, regardless of road or remaining moves, and remain visible during the hospital approach. The map frames the player and campus when the pin first appears. Other destination pins appear on the destination street within 400 meters, independent of the number of short address segments remaining. Hospital arrival requires reaching the marked ambulance bay. Red EMS signs and the selected turn guide the final approach. Pins can also be shown throughout practice.

**Driver view** opens by default for new sessions. The Map button switches to an overhead view and the session remembers that choice. Station 96 departures start just outside the bay, facing across a wide simulated driveway. Choose left for north or right for south on Springfield Pike, then press Drive to cross the apron and turn. The route log measures travel on mapped roads from the driveway exit. Choose the next road with the same arrows or touch controls as the map. Look left or right while stopped, then tap Forward to center the view. Tap ↑ or Drive for one move, or hold it to carry speed through clear straight exits. While driving, press ← or → to queue the next available turn on that side. The yellow banner shows the turn, distance and street name when enabled. Press the same arrow again to cancel. Release ↑ to finish the current move and any queued turn, or tap ↑ while moving to brake. Tap again to resume. Held driving stops at arrival, dead ends, blocked crossings and junctions without a clear forward exit. Select 1×, 3× or 6× playback, or Skip ahead to finish the move immediately. Switching to Map or opening route review completes the current move. The session keeps the chosen view and the last completed practice point. Review opens the overhead map.

The windshield projects the local road geometry and OpenStreetMap building outlines. The smaller footprints in `practice-footprints.json` load only in Driver view. The nine hospital campuses use separate OpenStreetMap outlines on the practice map and in the windshield. Lanes, heights, facades, parking areas, landscaping, hospital entrance details and speed are illustrative. The modeled bays are for practice only. See [location evidence and limitations](PRACTICE-STREET-COVERAGE.md#ambulance-bays) before using hospital practice.

**Building numbers** is on by default in Driver view. Number plates use mapped building addresses, saved landmark addresses and unambiguous address points inside footprints. The closest visible walls get priority so plates stay readable on a phone. Coverage is partial. Numbers can be hidden independently of street names and landmarks. Building styles use mapped tags, selected local landmarks and estimates from land use and footprint size where tags are missing. Churches, fuel stations, apartments, warehouses, schools, civic buildings and firehouses have distinct features. This is a road-following route exercise without free steering, traffic or real-time navigation.

Industrial and commercial buildings use a fixed mix of brick, metal, glass and concrete facades based on footprint size, landmark and location. The parking generator estimates street-facing walls, parking rows, concrete walks and separate loading aprons using available space around the footprints. The [district access build](PRACTICE-STREET-COVERAGE.md#building-access) combines these estimates with mapped driveways, aisles and building uses. Regenerate both `practice-sites.js` and `practice-parking.json` with `node scripts/build-practice-parking.mjs` after rebuilding outlines, then rebuild access.

**Traffic controls** use the cached OpenStreetMap nodes that match road geometry on the practice network. Direction tags distinguish individual approaches from all-way stops. Signal heads, posts, stop lines and phase timing are illustrative. The signals and stops are visual cues and do not brake the unit. Coverage is incomplete and field conditions may differ. Use this for practice only.

Parked cars are decorative. Their placement is fixed across sessions and includes simulated driveways and parking spaces around the mapped buildings. Run `python3 scripts/build-practice-traffic.py` after refreshing the OSM extracts and network, then `node scripts/build-practice-parking.mjs` after rebuilding the district footprints. Run `node tests/practice-traffic-browser.mjs` with the local server to check the controls and parked cars in the cab.

**Street names** shows green signs at named intersections in Driver view. The arrows are relative to the direction you are looking. Compass letters identify the direction of travel on each branch, and yellow marks the selected exit. Only available branches get arrows, respecting one-way streets and the simulated rail closure. Selecting a direction keeps the cab facing forward until you drive.

The retro console scenery is procedurally drawn in a low-resolution buffer with original art, then composited with sharp labels and the ambulance instruments. The gold marker on the wheel follows turns. Roads and sightlines in Woodlawn and Lincoln Heights follow [local USGS terrain](PRACTICE-STREET-COVERAGE.md#district-elevation). The cab pitches gently with the road. Bridge decks and foundations are approximations. The simulator uses more weathered pavement, grass and facades in Lincoln Heights and on the approach east of the Marion Road tracks. This visual cue is illustrative and does not report actual street or property conditions.

**Hydrants** toggles roadside models and map icons at zoom 15 or closer. The 391 points in `dist/practice-hydrants.js` estimate the tips of identifiable hydrant pins from 11 supplied Active911 screenshots. The screenshots were aligned to street intersections, and overlapping markers were merged. Driver view shifts models out of travel lanes toward the nearest shoulder. Coverage is partial. The colors reproduce the supplied map symbols and do not verify flow, service status or current location. Use only for practice. There is no live Active911 connection. Run `node tests/practice-roadside-browser.mjs` against the local server to check the controls and views.

The Landmarks switch controls building signs independently of street names. At zoom 16 or closer, signs appear within 250 m of the unit, or the map center before a trip and during review. Review temporarily reveals both kinds of labels. The optional 3D buildings layer uses a north-up oblique projection at zoom 15 and closer. Heights are schematic estimates from mapped floor counts or footprint size. Routes and controls use the same underlying road network in both views.

Run `python3 scripts/build-landmark-buildings.py` with the cached district OSM extracts to rebuild the outlines, number plates and fuel canopies. Apply `python3 scripts/build-practice-bays.py` once to a freshly built network, then use `python3 scripts/build-practice-campuses.py` with Shapely 2.1 to rebuild the nine campuses. The district script keeps selected storefronts below the general 300 m² cutoff. Captions and colors live in `dist/practice-landmarks.js`. With the app running locally, `node tests/practice-landmarks-browser.mjs` checks signs and layout at desktop and phone widths. Run `node tests/practice-facades-browser.mjs` for building numbers and storefronts and `node tests/practice-continuous-browser.mjs` for held driving, queued turns and hospital arrivals.

Highway moves are bounded to 850 meters and hospital campus moves to 70 meters. Bethesda approaches include SR-126 east to I-71 north and I-275 east to Exit 50, with available exit and destination signs. Hospital campus road networks provide incremental approach and departure choices. Every address is projected onto its matching named street, including 529 Matthews Drive. Shivers, Able, Love and Hunter use the saved District map correction. Session storage preserves trips and preferences; a network revision change resets incompatible saved trips.

Lincoln Heights calls have a 20% simulated Marion crossing closure, maintained for the return trip. A stationary freight train follows the mapped rail line through the crossing with lowered gates and flashing lamps during a closure. Open crossings have no train or lowered gates. Run `node tests/practice-freight-browser.mjs` against the local server to check both approaches, phone layout and industrial buildings. One-way roads and closures constrain available moves. Data uses OpenStreetMap / OSRM and saved local landmarks; the regional corridors are limited, and the models cannot verify current ambulance access, turn restrictions or live conditions.

Refresh source extracts with `node scripts/fetch-practice-data.mjs` and `node scripts/fetch-practice-refinements.mjs` (network access), then `python3 scripts/assemble-practice-data.py` and `node scripts/build-practice-network.mjs '../tmp/practice-assembled.json'`. The ignored task-level `../tmp/practice-data/` stores source extracts. Public county address points are cached in `scripts/data/practice-addresses.json`; refresh them with `node scripts/fetch-practice-addresses.mjs` (network access). `node scripts/update-practice-addresses.mjs` enriches the existing graph while preserving local corrections. Full network builds also apply this supplement. The import matches street names and districts, rejects deleted/historic records, deduplicates numbered addresses, and checks two-way reachability with the Marion crossing closed. County Shivers/Hunter numbering is withheld because its labels conflict with the saved local correction. See `PRACTICE-STREET-COVERAGE.md` for coverage and remaining name differences. The refiner applies saved court geometry, address placement and bounded road segments.

Validation: `npm test` checks the existing application plus destination reachability, all nine hospital round trips, rail detours, one-way roads, address/court placement, firehouse choices, cycling through Continue, U-turn selection, bounded movement and automatic destination pins.

Pad prompts remind crews to switch the monitor lead to PADS in Sick patient, Cardiac arrest / ROSC, Trauma arrest, and Pediatric cardiac arrest. Shock index keeps the input controls mounted while typing and displays the entered HR ÷ systolic BP calculation alongside the result.
