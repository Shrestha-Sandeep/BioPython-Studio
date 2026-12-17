/* Invented 8×8 fluorescence fields. The manual labels are part of the exercise. */
"use strict";
(() => {
  const fields=[
    {
      pixels:[
        [8,8,7,9,10,9,8,9],
        [9,210,220,9,11,10,9,8],
        [8,190,202,9,12,10,9,8],
        [8,9,10,10,10,10,9,8],
        [8,9,9,9,165,184,9,8],
        [8,9,9,9,191,176,9,8],
        [8,9,9,9,9,9,9,8],
        [8,9,9,9,9,9,9,255]
      ],
      threshold:150,
      manual_count:2
    },
    {
      pixels:[
        [8,8,7,9,10,9,8,9],
        [9,210,220,9,11,10,9,8],
        [8,190,202,9,12,10,9,8],
        [8,9,10,10,10,10,9,8],
        [8,9,9,9,130,142,9,8],
        [8,9,9,9,121,135,9,8],
        [8,9,9,9,9,9,9,8],
        [8,9,9,9,9,9,9,8]
      ],
      threshold:150,
      manual_count:2
    }
  ];
  const maskCode="mask = [[value >= threshold for value in row] for row in pixels]\n";
  const grouping=`def component_sizes(mask):
    """Count pixels in each group connected by a shared edge."""
    remaining = {(r, c) for r, row in enumerate(mask)
                 for c, bright in enumerate(row) if bright}
    sizes = []
    while remaining:
        stack = [remaining.pop()]
        size = 0
        while stack:
            r, c = stack.pop()
            size += 1
            for neighbor in [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]:
                if neighbor in remaining:
                    remaining.remove(neighbor)
                    stack.append(neighbor)
        sizes.append(size)
    return sizes

`;
  const definitions=[
    {
      title:"Make a brightness mask",chapter:"I05",
      why:"A mask marks the pixels that are bright enough to inspect.",
      task:"Make a grid called mask with True for each pixel at or above threshold and False for the rest. Keep the same rows and columns as pixels.",
      starter:"# pixels is a list of rows. threshold is the brightness cutoff.\n",
      hint:"Use a loop over rows and a loop over the values in each row. Compare each value with threshold.",
      assertion:"mask == [[value >= threshold for value in row] for row in pixels]"
    },
    {
      title:"Count connected objects",chapter:"I06",
      why:"A spot can contain several bright pixels. Count groups of connected pixels.",
      task:"Use the supplied component_sizes function to count the connected groups in mask. Store the number of groups in candidate_count. Include isolated pixels for this step.",
      starter:grouping+maskCode,
      hint:"component_sizes(mask) returns a list with one size per group. How do you get the length of a list?",
      assertion:i=>"candidate_count == "+(i===0?3:1)
    },
    {
      title:"Compare with the manual count",chapter:"I10",
      why:"A bright group is a candidate. The manual count is the reference for this exercise.",
      task:"Calculate error as candidate_count minus manual_count. Save 'overcount', 'undercount', or 'match' in assessment. This signed error tells you which way the count went.",
      starter:grouping+maskCode+"candidate_count = len(component_sizes(mask))\n",
      hint:"A positive error means your code found more candidates than the manual count. A negative error means it found fewer.",
      assertion:i=>i===0?"error == 1 and assessment == 'overcount'":"error == -1 and assessment == 'undercount'"
    }
  ];
  const goals=definitions.map(({title,chapter,why,task,starter,hint,assertion},i)=>({
    id:"EXOPHER-IMAGES-"+(i+1),title,chapter,why,
    phases:{apply:{description:task,starter_code:starter,preview_inputs:fields[0],
      public_checks:fields.map((inputs,n)=>({inputs,assertions:[typeof assertion==="function"?assertion(n):assertion]}))}},
    hints:{apply:[hint]}
  }));
  window.BioPythonExopherImages={title:"Exopher Image Project",goals};
})();
