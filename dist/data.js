export const protocol='https://academyofmedicine.org/aws/AOMC/asset_manager/get_file/965819?ver=3';
export const protocolChanges='https://academyofmedicine.org/aws/AOMC/asset_manager/get_file/965815?ver=1';
export const modules=[
  {id:'sick',title:'Sick patient',short:'Sick patient',icon:'caution',color:'red',source:'SB200 · M401 · SB204 · C300 · C301 · C307',page:59,
    refs:[['Crashing patient · SB200',59],['Shock / push-dose epi · M401',93]],
    arrestRefs:[['Arrest · SB204',67],['VF / VT · C300',75],['PEA / asystole · C301',76],['Post-ROSC · C307',83]],
    sections:[
      ['Prepare',[
        {id:'main-o2',text:'Turn main O2 AND cabin power on'},
        {id:'bp-cycling',text:'Set BP to cycle every 3 minutes (Q3)'},
        {id:'roles',text:'Assign roles before things get worse',note:'Leader · airway · access / medications · scene control'},
        {id:'pads-early',text:'Put pads on early',note:'Switch monitor lead to PADS. Pacing / cardioversion ready.',tool:['cardio','Defib / cardioversion']},
        {id:'lucas-staged',text:'Place the LUCAS backboard under the patient while they still have a pulse'},
        {id:'saline-ready',text:'Spike a bag of saline; prepare the pressure infuser if using it'},
        {id:'push-dose-ready',text:'Prepare and clearly label push-dose epinephrine',protocol:['PUSH-DOSE EPI · M401',93],tool:['medications','Push-dose epi guide','push-epi']}
      ]],
      ['Airway supplies ready',[
        {id:'respiratory-distress',text:'Prepare respiratory drugs',protocol:['SYMPTOM BASED RESPIRATORY DISTRESS · SB202',64]},
        {id:'suction-ready',text:'Suction on and within reach'},
        {id:'airway-staged',text:'Stage BVM, backup airway, ETT, bougie, and laryngoscope; open lube pack',note:'Have waveform capnography and the tube holder ready.',tool:['intubation','Intubation checklist']}
      ]],
      ['Before you move',[
        {id:'backup-access',text:'Prepare a second IV / IO if needed',protocol:['IO / LIDOCAINE · T709',224]},
        {id:'movement-plan',text:'Ensure airway is 100% secure and ETCO₂ is being watched'},
        {id:'hospital-activation',text:'Activate the hospital early'}
      ]]

    ]},
  {id:'arrest',title:'Cardiac arrest',short:'Cardiac arrest',icon:'skull',color:'red',source:'SB204 · C300 · C301 · C307 · T706',page:67,
    refs:[['Arrest · SB204',67],['VF / VT · C300',75],['PEA / asystole · C301',76],['Post-ROSC · C307',83]],
    sections:[
      ['Arrive ready',[
        {id:'main-o2',text:'Turn main O2 AND cabin power on'},
        {id:'code-lead',text:'Name the code lead out loud'},
        {id:'lucas-in',text:'Take the LUCAS in'},
        {id:'code-gear',text:'Bring the monitor, suction, airway bag, and drug bag'},
        {id:'code-roles',text:'Assign airway, compressions, IV / IO + medications, and scene control'}
      ]],
      ['Run the code',[
        {id:'cpr-pads',text:'Start CPR and attach pads immediately. Select PADS.'},
        {id:'rhythm',text:'Analyze rhythm now. Shock VF / pulseless VT immediately and resume CPR.',note:'Consider changing the pad vector after three failed shocks.',protocol:['VF / VT · C300',75]},
        {id:'firm-surface',text:'Get the patient out of bed / onto a firm CPR surface'},
        {id:'compressors',text:'Rotate compressors every 2 minutes'},
        {id:'access-meds',text:'Attempt IV first. Use IO if IV is not feasible or immediately successful.',note:'Keep trying for IV as time allows. Prepare rhythm-specific medications during CPR.'},
        {id:'lucas-applied',text:'Apply LUCAS if indicated at a scheduled rhythm check',note:'Prioritize manual CPR, usually at least 3 rounds unless moving early. Apply before moving. Do not pause early for placement.',protocol:['MECHANICAL CPR · SB204',70]},
        {id:'reversible-causes',text:'Work through reversible causes'},
        {id:'defib-precharge',text:'PRE-CHARGE DEFIB before the rhythm / pulse check',note:'Keep CPR going while charging. Confirm a shockable rhythm and clear everyone before a shock; disarm if no shock is indicated.',protocol:['CHARGE DURING CPR · SB204',68]},
        {id:'rhythm-recheck',text:'Recheck rhythm / pulse every 2 minutes',note:'Avoid earlier pauses except for immediate defibrillation.'}
      ]],
      ['Prepare for possible ROSC',[
        {id:'rosc-movement',text:'Plan movement / extrication now',note:'Consider early transport for persistent shockable rhythm, severe hypothermia or other ECMO candidates.',protocol:['TRANSPORT · SB204',69]},
        {id:'rosc-epi',text:'Have a clearly labeled push-dose epi syringe ready',protocol:['POST-ROSC PRESSORS · C307',84],tool:['medications','Push-dose epi guide','push-epi']},
        {id:'rosc-sedation',text:'Plan post-ROSC sedation doses',protocol:['SEDATION AFTER INTUBATION · T706',218],tool:['sedation','Ketamine / Versed dosing']}
      ]],
      ['When the pulse comes back',[
        {id:'rosc-care',text:'Follow post-ROSC care',protocol:['POST-ROSC CARE · C307',83]},
        {id:'rosc-monitoring',text:'Recheck airway, ETCO₂, BP and perfusion. Keep monitor and pads connected through transport.',note:'If LUCAS was used, leave it in place, off or on standby.'},
        {id:'rosc-ecg',text:'Get the post-ROSC 12-lead'},
        {id:'rosc-hospital',text:'Notify the hospital; confirm the movement plan'}
      ]]
    ]},
  {id:'cardio',title:'Defibrillation / cardioversion',short:'Defib / cardioversion',icon:'bolt',color:'amber',tag:'CARDIAC',source:'C300 · C304 · C306',page:75,
    refs:[['VF / pVT · C300',75],['Wide complex · C304',80],['Narrow complex · C306',82]],
    sections:[
      ['Shock dosing guide',[]],
      ['Synchronized cardioversion',[{id:'0',text:'Enable Sync; confirm R wave markers'},{id:'1',text:'CLEAR'},{id:'3',text:'Recheck Sync before next shock'}]],
      ['After therapy',[{id:'repeat-vitals',text:'Repeat vitals post shock'},{id:'12-lead',text:'Obtain 12 lead post shock'}]]
    ]},
  {id:'sedation',title:'Sedation',short:'Sedation',icon:'syringe',color:'purple',tag:'PROCEDURE',source:'C304 · C306 · M408 · T706',page:80,
    refs:[['Wide complex · C304',80],['Narrow complex · C306',82],['Restraint · M408',104],['Pediatric restraint · P616',192],['After intubation · T706',218]],
    sections:[
      ['Preparation',[{id:'0',text:'Confirm indication and sedation pathway',note:'For restraint, assess violence risk with the Brøset Violence Checklist (M408). Never transport prone.'},'Check allergies, prior medications, and contraindications','Baseline mental status, BP, and breathing',{id:'bp-cycling',text:'Set BP to cycle every 5 minutes (Q5)'},{id:'3',text:'Prepare suction, ventilation, and backup airway'}]],
      ['Medication safety',['Confirm agent, concentration, route, dose, and maximum','Obtain medical-control orders as required','Cross-check medication / route with team member']],
      ['Monitoring & handoff',['Monitor ECG, SpO₂, and waveform capnography as indicated','Recheck ventilation, BP, and consciousness','Record medication, time, response, and repeat-dose orders']],
      ['Post-intubation sedation',[
        {id:'post-intubation',text:'Provide post-intubation analgesia / sedation as indicated',note:'Secure ETT. Monitor ECG, SpO₂ and ETCO₂ continuously. Sedate patients given paralytics. Give analgesia first when feasible. Document RASS every 5 min until −2 to −4, then every 10 min.',protocol:['POST-INTUBATION SEDATION · T706',218]},
        'Reassess pain, sedation, and BP; hand off medications / times'
      ]]
    ]},
  {id:'intubation',title:'Intubation',short:'Intubation',icon:'laryngoscope',color:'blue',tag:'AIRWAY',source:'T704 · T705 · T706 · A102',page:216,
    refs:[['Intubation · T705',216],['Airway · T704',212],['Assisted intubation · A102',21],['After intubation · T706',218]],
    sections:[
      ['Prepare',[{id:'main-o2',text:'Turn main O2 AND cabin power on'},
        {id:'0',text:'Confirm indication, scope, and airway plan'},{id:'1',text:'Position / preoxygenate; optimize hemodynamics'},{id:'2',text:'Set up and test suction'},
        {id:'3',text:'Prepare adult ETT: 7.0 or 8.0 mm; bougie, lube, laryngoscope',note:'Choose size for patient anatomy; pediatric sizing: Broselow tape.'},
        {id:'4',text:'Prepare waveform capnography, tube holder, and backup airway'},
        {id:'push-dose-epi',text:'Have push-dose epinephrine ready',protocol:['PUSH-DOSE EPI · M401',93]}
      ]],
      ['Intubate',['Assign operator and backup','Intubate per T705; do not interrupt CPR','Confirm continuous waveform ETCO₂ and bilateral breath sounds',
        {text:'Adult depth: start at 22 cm at teeth; inflate cuff / document depth',note:'Adjust to anatomy; confirm waveform ETCO₂ and bilateral breath sounds. Pediatric depth is patient-specific.'},
        'Secure tube; confirm ventilation'
      ]],
      ['Reassess',['Recheck placement / waveform after every movement','Monitor SpO₂, ETCO₂, and BP',
        {id:'documentation',text:'Document tube size / depth, attempts, and response'}
      ]],
      ['Post-intubation sedation',[
        {id:'post-intubation',text:'Provide post-intubation analgesia / sedation as indicated',note:'Secure ETT. Monitor ECG, SpO₂ and ETCO₂ continuously. Sedate patients given paralytics. Give analgesia first when feasible. Document RASS every 5 min until −2 to −4, then every 10 min.',protocol:['POST-INTUBATION SEDATION · T706',218],tool:['sedation','Sedation checklist']}
      ]]
    ]},
  {id:'ams',title:'Altered mental status',short:'Altered mental status',icon:'brain',color:'teal',tag:'ASSESSMENT',source:'SB201 · M414 · M420',page:62,
    refs:[['AMS · SB201',62],['Stroke · M414',122],['Naloxone leave-behind · M420',130]],
    sections:[['Immediate neuro checks',[{id:'bgl',text:'Check BGL'},{id:'stroke',text:'Stroke assessment'},{id:'pupils',text:'Check pupils'}]]]},
  {id:'trauma',title:'Trauma',short:'Trauma',icon:'handgun',color:'orange',tag:'ASSESSMENT',source:'S500 · S505 · S506 · S510 · S512',page:135,
    refs:[['Trauma assessment · S500',135],['Hemorrhagic shock · S505',148],['Head / spine · S506',151],['Pain control · S510',156],['Crush injury · S512',161]],
    sections:[
      ['M · Bleeding',[{id:'main-o2',text:'Turn main O2 AND cabin power on. Turn up the heat.'},{id:'bleeding',text:'Control bleeding'},{id:'bp-cycling',text:'Set BP to cycle every 3 minutes (Q3)'}]],
      ['A · Airway',[{id:'airway',text:'Check and control airway'}]],
      ['R · Respirations',[{id:'chest-assessment',text:'Assess chest, ventilation, oxygenation'},{id:'chest-treatment',text:'Treat life-threatening chest injuries with decompression, chest seals'}]],
      ['C · Circulation',[{id:'vascular-access',text:'Establish IV / IO access as indicated',protocol:['IO / LIDOCAINE · T709',224]},{id:'strip-clothes',text:'Strip clothes'},{id:'body-sweep',text:'Full body sweep including armpits and back'},{id:'blood-thinners',text:'Check blood thinners and antiplatelets'},{id:'head-neck',text:'Assess head / neck injury and pupils'}]],
      ['H · Heat',[{id:'warmth',text:'Turn on the heat and remove wet clothing'},{id:'jewelry',text:'Remove constricting jewelry'}]]
    ]}

];
export const checklistId=(moduleId,sectionIndex,item,itemIndex)=>`${moduleId}-${sectionIndex}-${typeof item==='string'?itemIndex:item.id??itemIndex}`;
export const causes=[['oxygen','Hypoxia / hypercapnia','Airway, oxygenation, ventilation, capnography'],['glucose','Glucose abnormality','Obtain and document blood glucose'],['stroke','Stroke / neurologic event','Stroke assessment, pupils, last known well'],['seizure','Seizure / postictal state','Witnessed activity, duration, recovery'],['toxic','Medication / toxin / alcohol','Recent doses, exposures and substances. For known or suspected opioid misuse, dispense naloxone to patient or bystanders per department policy (M420).'],['cardiac','Cardiac cause / poor perfusion','ECG, blood pressure, rhythm'],['infection','Infection / sepsis','Temperature, suspected source, perfusion'],['trauma','Trauma / head injury','Injury survey, history, anticoagulants'],['metabolic','Other metabolic cause','History, comorbidities, available findings']];
export const ages=['0–3 mo','6 mo','9–24 mo','3 yr','6 yr','8 yr','10 yr','12 yr','14 yr'];
export const weights=[3,5,10,15,20,25,30,40,50];
export const pediatricTubes=['3.0–3.5','3.5','4.0–4.5','5.0','5.5','6.0','6.5','7.0','7.0'];
export const igelSource='https://www.intersurgical.com/info/igel-anaesthesia';
export const igelSizes=[{size:1,min:2,max:5},{size:1.5,min:5,max:12},{size:2,min:10,max:25},{size:2.5,min:25,max:35},{size:3,min:30,max:60},{size:4,min:50,max:90},{size:5,min:90,max:Infinity}];
export const igelForWeight=kg=>Number.isFinite(kg)&&kg>0?igelSizes.filter(s=>kg>=s.min&&kg<=s.max):[];
// Source-table values, not interpolation. Null means not listed for this age category.
// Each row retains its indication, route and concentration. Clinical release is pending review.
const row=(name,route,concentration,doses,volumes,unit='mg',note='',page=261)=>({name,route,concentration,doses,volumes,unit,note,page});
export const medications=[
row('Acetaminophen · pain','PO','160 mg / 5 mL',[45,75,150,225,300,375,450,600,750],[1.4,2.3,4.7,7,9.4,12,14,19,23],'mg','Pain only. P611 begins at 6 months. Fever dosing uses M400.'),
row('Adenosine · initial dose','IV','3 mg/mL',[.3,.5,1,1.5,2,2.5,3,4,5],[.1,.17,.33,.5,.67,.83,1,1.3,1.7],'mg','P604: medical control; rapid IV push followed by rapid 10 mL NS flush.'),
row('Amiodarone · cardiac arrest','IV/IO','50 mg/mL',[15,25,50,75,100,125,150,200,250],[.3,.5,1,1.55,2,2.5,3,4,5],'mg','At 15 kg the table prints 75 mg / 1.55 mL. At 50 mg/mL, 75 mg equals 1.5 mL. Confirm the discrepancy before drawing.'),
row('Atropine','IV/IO','0.1 mg/mL',[.06,.1,.2,.3,.4,.5,.5,.5,.5],[.6,1,2,3,4,5,5,5,5],'mg','Appendix J prints 0.06 mg at 3 kg. P603 lists a 0.1 mg minimum. Use P603 for bradycardia.'),
row('Sodium bicarbonate','IV/IO','8.4% · 1 mEq/mL',[3,5,10,15,20,25,30,40,50],[3,5,10,15,20,25,30,40,50],'mEq'),
row('Dextrose 10%','IV/IO','0.1 g/mL',[1.5,2.5,5,7.5,10,12.5,15,20,25],[15,25,50,75,100,125,150,200,250],'g'),
{...row('Dextrose 25%','IV/IO','0.25 g/mL',[1.5,2.5,5,null,null,null,null,null,null],[6,10,20,null,null,null,null,null,null],'g','Appendix J lists these doses in the youngest columns. P608 says to use D10 only below age 3 or below 15 kg. For alternatives, follow P608.'),useProtocol:[179,'P608']},
row('Dextrose 50%','IV/IO','0.5 g/mL',[null,null,null,7.5,10,12.5,15,20,25],[null,null,null,15,20,25,30,40,50],'g'),
row('Diphenhydramine','IM/IV','50 mg/mL',[null,null,10,15,20,25,30,40,50],[null,null,.2,.3,.4,.5,.6,.8,1]),
row('Epinephrine · cardiac arrest','IV/IO','0.1 mg/mL',[.03,.05,.1,.15,.2,.25,.3,.4,.5],[.3,.5,1,1.5,2,2.5,3,4,5],'mg','P601: repeat every 3–5 minutes; maximum 1 mg per IV/IO dose.'),
row('Epinephrine · anaphylaxis','IM','1 mg/mL',[null,.1,.1,.15,.3,.3,.3,.5,.5],[null,.1,.1,.15,.3,.3,.3,.5,.5],'mg','Use P609 to confirm the age or estimated-weight band and check for overlap. Auto-injector doses are separate.'),
{...row('Epinephrine · push dose','IV','10 mcg/mL',[3,5,10,15,20,20,20,20,20],[.3,.5,1,1.5,2,2,2,2,2],'mcg'),perDose:true,dosingRule:'1 mcg/kg · max 20 mcg per dose'},
row('Fentanyl','IV/IO/IM/SC','50 mcg/mL',[null,5,10,15,20,25,30,40,50],[null,.1,.2,.3,.4,.5,.6,.8,1],'mcg'),
row('Fentanyl','IN','50 mcg/mL',[null,10,20,30,40,50,60,80,100],[null,.2,.4,.6,.8,1,1.2,1.6,2],'mcg'),
row('Glucagon','IM','1 unit/mL · table label',[.5,.5,.5,.5,1,1,1,1,1],[.5,.5,.5,.5,1,1,1,1,1],'mg'),
row('Hypertonic saline · increased ICP','IV','3%',[12,20,40,60,80,100,120,160,200],null,'mL','Once; maximum 500 mL. Confirm indication in the full protocol.'),
row('Ketamine · pain','IV/IO','10 mg/mL',[null,null,null,null,4,5,6,8,10],[null,null,null,null,.4,.5,.6,.8,1],'mg','100 mg/mL is not recommended for pediatric IV/IO in App J.'),
row('Ketamine · pain','IV/IO','50 mg/mL',[null,null,null,null,4,5,6,8,10],[null,null,null,null,.08,.1,.12,.16,.2]),
row('Ketamine · pain','IN','50 mg/mL',[null,null,null,null,12,15,18,24,30],[null,null,null,null,.24,.3,.36,.48,.6],'mg','10 mg/mL is not recommended for pediatric IN in App J.',262),
row('Ketamine · pain','IN','100 mg/mL',[null,null,null,null,12,15,18,24,30],[null,null,null,null,.12,.15,.18,.24,.3],'mg','',262),
row('Lidocaine · cardiac arrest','IV/IO','20 mg/mL',[3,5,10,15,20,25,30,40,50],[.15,.25,.5,.75,1,1.25,1.5,2,2.5],'mg','',262),
row('Lidocaine · before IO infusion','IO','20 mg/mL',[null,null,null,null,null,null,null,1,1],null,'mL','Prime extension tubing with lidocaine, not saline, for IO pain control. Let dwell 60 seconds before the saline flush. Small pediatric doses: follow device instructions for direct-hub administration.',262),
row('Methylprednisolone','IV/IO/IM/PO','62.5 mg/mL',[null,null,null,30,30,60,60,60,60],[null,null,null,.5,.5,1,1,1,1],'mg','Volumes are rounded as printed in App J.',262),
row('Midazolam · seizures','IM/IN/Buccal','5 mg/mL',[.6,1,2,5,5,5,5,10,10],[.12,.2,.4,1,1,1,1,2,2],'mg','P610 uses actual-weight bands. See the protocol for cap and route-specific instructions.',262),
row('Midazolam · seizures','IV','5 mg/mL',[.3,.5,1,1.5,2,2.5,3,4,5],[.06,.1,.2,.3,.4,.5,.6,.8,1],'mg','',262),
row('Midazolam · sedation','IV/IO','5 mg/mL',[.3,.5,1,1.5,2,2.5,3,4,5],[.06,.1,.2,.3,.4,.5,.6,.8,1],'mg','Indication-specific authorization applies; this row does not authorize general procedural sedation.',262),
row('Midazolam · sedation','IM/IN','5 mg/mL',[.6,1,2,3,4,5,6,8,10],[.12,.2,.4,.6,.8,1,1.2,1.6,2],'mg','Indication-specific authorization applies; see P616 for chemical restraint.',262),
row('Morphine sulfate','IV/IM','10 mg/mL',[null,null,null,1.5,2,2.5,3,4,5],[null,null,null,.15,.2,.25,.3,.4,.5],'mg','P611 restricts morphine for pediatric pain to ages 6 to under 16. Check actual age.',262),
row('Naloxone','All routes in App J','1 mg/mL',[.3,.5,1,1.5,2,2,2,2,2],[.3,.5,1,1.5,2,2,2,2,2],'mg','Confirm route and formulation with the applicable protocol.',262),
row('Normal saline bolus','IV/IO','0.9%',[60,100,200,300,400,500,600,800,1000],null,'mL','20 mL/kg reference; indication-specific limits and reassessment apply.',262),
row('Ondansetron','IV','2 mg/mL',[null,null,1.5,2,3,4,4,4,4],[null,null,.75,1,1.5,2,2,2,2],'mg','Confirm age eligibility in M405.',262),
row('Ondansetron','PO','4 mg tablet',[null,null,null,4,4,4,4,4,4],null,'mg','',262),
row('Prednisolone','PO','3 mg/mL',[null,null,null,30,30,60,60,60,60],[null,null,null,10,10,20,20,20,20],'mg','',262),
row('Prednisone','PO','20 mg tablets',[null,null,null,30,30,60,60,60,60],null,'mg','30 mg = 1.5 tablets; 60 mg = 3 tablets.',262),
row('Tranexamic acid','IV','10 mg/mL',[45,75,150,225,300,375,450,1000,1000],[4.5,7.5,15,22.5,30,37.5,45,100,100],'mg','Confirm indication, age eligibility, preparation, and administration in S511.',262)
];
export function energies(index,adultMax){if(!Number.isInteger(index)||index<0||index>=weights.length||![200,360].includes(adultMax))return null;const w=weights[index];return [Math.min(Math.ceil(w*2),adultMax),Math.min(Math.ceil(w*4),adultMax),Math.min(Math.ceil(w*10),adultMax)];}
