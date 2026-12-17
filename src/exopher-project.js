/* Synthetic teaching data. No records are drawn from a real experiment. */
"use strict";
(() => {
  const csv=`replicate,condition,worm_id,field_id,exophers
R1,control,W01,F01,0
R1,control,W01,F02,2
R1,control,W02,F01,3
R2,control,W03,F01,0
R2,control,W03,F02,2
R2,control,W04,F01,1
R3,treated,W05,F01,1
R3,treated,W05,F02,3
R3,treated,W06,F01,4
R4,treated,W07,F01,3
R4,treated,W07,F02,5
R4,treated,W08,F01,3
R4,treated,W08,F02,
R4,treated,W07,F02,5
`;
  const changed=csv.replace("W01,F01,0","W01,F01,4").replaceAll("W08","W09");
  const load="from io import StringIO\nimport pandas as pd\n\n";
  const clean=load+"rows = pd.read_csv(StringIO(csv_text))\nclean = rows.drop_duplicates().dropna(subset=['exophers'])\n";
  const summarize=clean+
    "worms = clean.groupby(['replicate', 'condition', 'worm_id'], as_index=False)['exophers'].mean()\n"+
    "replicates = worms.groupby(['replicate', 'condition'], as_index=False)['exophers'].mean()\n";
  const fixtures=[csv,changed];
  const steps=[
    {
      title:"Count fields per worm", chapter:"I07",
      task:"Read csv_text as a table. Store the number of rows for each worm in field_counts. Count every row for now, even duplicates and missing measurements.",
      starter:load,
      hint:"Use pd.read_csv(StringIO(csv_text)), then group by worm_id and call .size(). Use .to_dict() if you prefer a dictionary.",
      checks:fixtures.map((csv_text,i)=>({inputs:{csv_text},assertions:[
        `dict(field_counts) == {'W01':2,'W02':1,'W03':2,'W04':1,'W05':2,'W06':1,'W07':3,'${i?"W09":"W08"}':2}`
      ]}))
    },
    {
      title:"Clean the table", chapter:"I07",
      task:"Load csv_text into rows. Save a cleaned table as clean. Remove exact duplicate rows and exclude rows with a missing exopher count. Keep real zeros.",
      starter:load+"rows = pd.read_csv(StringIO(csv_text))\n",
      hint:"Use .drop_duplicates() first. Then use .dropna(subset=['exophers']). A missing value is different from a count of zero.",
      checks:fixtures.map((csv_text,i)=>({inputs:{csv_text},assertions:[
        "list(clean.columns) == ['replicate','condition','worm_id','field_id','exophers']",
        "len(clean) == 12 and not clean.duplicated().any() and not clean.exophers.isna().any()",
        `sorted(clean.exophers.tolist()) == ${i?"[0,1,1,2,2,3,3,3,3,4,4,5]":"[0,0,1,1,2,2,3,3,3,3,4,5]"}`
      ]}))
    },
    {
      title:"Give each worm equal weight", chapter:"I11",
      task:"Calculate the mean exopher count per field for each worm. Then average those worm means within each replicate. Store the four rows in replicates with columns replicate, condition, and exophers.",
      starter:clean+"\n",
      hint:"Group by replicate, condition and worm_id first. Use mean() for exophers. Then group those results by replicate and condition and use mean() again. Use as_index=False for both groupings.",
      checks:fixtures.map((csv_text,i)=>({inputs:{csv_text},assertions:[
        "list(replicates.columns) == ['replicate','condition','exophers']",
        "replicates.sort_values('replicate').replicate.tolist() == ['R1','R2','R3','R4']",
        "replicates.sort_values('replicate').condition.tolist() == ['control','control','treated','treated']",
        `replicates.sort_values('replicate').exophers.tolist() == [${i?3:2},1,3,3.5]`
      ]}))
    },
    {
      title:"Plot one dot per replicate", chapter:"I12", plot:true,
      task:"Using replicates, draw a scatter plot with condition on the x-axis and exophers on the y-axis. Use the supplied ax. Label the axes Condition and Mean exophers per field.",
      starter:summarize+"\nimport matplotlib.pyplot as plt\n\nfig, ax = plt.subplots()\n",
      hint:"Try ax.scatter(replicates['condition'], replicates['exophers']). Then use ax.set_xlabel() and ax.set_ylabel(). Each dot is a replicate mean.",
      checks:fixtures.map((csv_text,i)=>({inputs:{csv_text},assertions:[
        "ax.get_xlabel() == 'Condition' and ax.get_ylabel() == 'Mean exophers per field'",
        `sorted(float(y) for collection in ax.collections for _,y in collection.get_offsets()) == ${i?"[1,3,3,3.5]":"[1,2,3,3.5]"}`,
        "len(ax.get_xticklabels()) == 2 and [tick.get_text() for tick in ax.get_xticklabels()] == ['control','treated']",
        `sorted((int(x),float(y)) for collection in ax.collections for x,y in collection.get_offsets()) == [(0,1),(0,${i?3:2}),(1,3),(1,3.5)]`
      ]}))
    }
  ];
  const freshCsv=`replicate,condition,worm_id,field_id,exophers
B1,control,W11,F01,0
B1,control,W11,F02,0
B1,control,W11,F03,3
B1,control,W12,F01,1
B2,control,W13,F01,0
B2,control,W14,F01,2
B2,control,W14,F02,4
B3,treated,W15,F01,3
B3,treated,W15,F02,5
B3,treated,W16,F01,2
B4,treated,W17,F01,6
B4,treated,W17,F02,2
B4,treated,W18,F01,5
B4,treated,W18,F02,
B4,treated,W17,F01,6
`;
  const finalChecks=[freshCsv,freshCsv.replace("W11,F03,3","W11,F03,9")];
  steps.push({
    title:"Final challenge · a fresh dataset",chapter:"I12",plot:true,final:true,
    task:"Clean the new CSV. Keep real zeros. Give each worm equal weight within its replicate, then plot one dot per replicate by condition. Use an axis named ax. Label the axes Condition and Mean exophers per field.",
    starter:load+"import matplotlib.pyplot as plt\n\n",
    hint:"Read csv_text with StringIO. Drop exact duplicates and missing counts. Average fields within each worm, then average worm means within each replicate. Plot the replicate means by condition.",
    checks:finalChecks.map((csv_text,i)=>({inputs:{csv_text},assertions:[
      "ax.get_xlabel() == 'Condition' and ax.get_ylabel() == 'Mean exophers per field'",
      "set(tick.get_text() for tick in ax.get_xticklabels()) == {'control','treated'}",
      `sorted(([tick.get_text() for tick in ax.get_xticklabels()][int(x)], round(float(y),8)) for collection in ax.collections for x,y in collection.get_offsets()) == [('control',${i?1.5:1}),('control',${i?2:1.5}),('treated',3),('treated',4.5)]`
    ]}))
  });
  steps.forEach((s,i)=>{
    s.id="EXOPHER-"+(i+1);
    s.why=["Start by seeing how rows map to worms.","Missing counts and duplicates can change the result.",
      "A worm with more photographed fields should not get more weight.","Each dot summarizes one biological replicate.","Repeat the full analysis with a new table."][i];
    s.phases={apply:{description:s.task,starter_code:s.starter,preview_inputs:{csv_text:s.checks[0].inputs.csv_text},public_checks:s.checks}};
    s.hints={apply:[s.hint]};
  });
  function notebook(code,dataset=csv){
    const markdown=source=>({cell_type:"markdown",metadata:{},source});
    const python=source=>({cell_type:"code",metadata:{},source,execution_count:null,outputs:[]});
    return JSON.stringify({
      nbformat:4,nbformat_minor:4,
      metadata:{kernelspec:{name:"python3",display_name:"Python 3",language:"python"}},
      cells:[
        markdown("# Exopher Data Project\n\nRun the cells in order. The CSV contains invented measurements. The analysis uses pandas and matplotlib."),
        python("csv_text = "+JSON.stringify(dataset)),
        python(code.trimEnd()+"\n\n# Display the same figure in this notebook.\ndisplay(ax.figure)"),
        markdown("## Interpret the plot\n\nWhat does each dot represent? Describe how the groups look in these invented data and what four replicates can tell you.")
      ]
    },null,2);
  }
  window.BioPythonExopherProject={csv,title:"Exopher Data Project",goals:steps,notebook};
})();
