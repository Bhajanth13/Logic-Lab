/* The twelve lab programs. Each part has its ICs, its switches and LEDs, and its wires in the order you
   put them in. "A-u1.3" joins switch A to pin 3 of the IC in socket 1. */
(function (root) {
  'use strict';
  const T = root.KT || require('./lab.js');
  const PROGRAMS = [
    ['Basic logic gates', 'gate'], ['Gates from NAND and NOR', 'nand'], ['Full adder and subtractor', '+'], ['4-bit adder-subtractor', '±'], ['Comparators', '>'], ['Multiplexer and demultiplexer', 'mux'],
    ['BCD to 7-segment', '8.'], ['SR and JK flip-flops', 'JK'], ['Master-slave JK', 'layers'], ['Shift registers', 'shift'], ['Up-down counters', 'updown'], ['Ring and Johnson counters', 'ring']
  ].map(([name, sign], i) => ({ n: i + 1, name, sign }));
  const io = t => t.split(' ').filter(Boolean).map(q => { const [k, l, p] = q.split(':'); return p ? [k, l || k, p] : [k, l || k]; });
  const list = [], ex = (id, prog, name, chips, ins, outs, o) => list.push(Object.assign({ id, prog, name, chips: chips.split(' ').filter(Boolean), in: io(ins), out: io(outs), refs: [], tips: [] }, o));

  ex('kit', 0, 'Know the trainer kit', '', 'A B', 'X Y', {
    aim: 'Join a switch to an LED and see how the kit works.', parts: [['Join switch A to LED X', 'Tap the socket above switch A, then the socket below LED X.', 'A-X'], ['Join switch B to LED Y', 'The same again. Every wire joins two sockets.', 'B-Y']] });

  /* 1 */
  ex('g1', 1, 'AND, OR and NOT', '7408 7432 7404', 'A B', "P:AB Q:A+B N:A'", {
    aim: 'Check the truth tables of AND, OR and NOT.', refs: [['gates', 2], ['gates', 3], ['gates', 1]],
    parts: [['Wire the AND gate', 'A and B go to pins 1 and 2 of the 7408. Its output is pin 3.', 'A-u1.1 B-u1.2 u1.3-P'], ['Wire the OR gate', 'The 7432 has the same pins as the 7408.', 'A-u2.1 B-u2.2 u2.3-Q'], ['Wire the NOT gate', 'The 7404 has one input per gate: pin 1 in, pin 2 out.', 'A-u3.1 u3.2-N']],
    viva: [['Pins 7 and 14?', 'On these three ICs pin 14 is +5 V and pin 7 is ground.'], ['An open input?', 'On a TTL IC an input with no wire acts as 1.']] });
  ex('g2', 1, 'NAND and NOR', '7400 7402', 'A B', "P:(AB)' Q:(A+B)'", {
    aim: 'Check the truth tables of NAND and NOR.', refs: [['gates', 4], ['gates', 5]],
    parts: [['Wire the NAND gate', 'A and B go to pins 1 and 2. The output is pin 3.', 'A-u1.1 B-u1.2 u1.3-P'], ['Wire the NOR gate', 'On the 7402 pin 1 is the output. The inputs are pins 2 and 3.', 'A-u2.2 B-u2.3 u2.1-Q']],
    tips: [['7402 pins', 'The 7402 is the other way round: its output comes first, on pin 1.']], viva: [['Universal?', 'NAND and NOR are universal: each one alone can make every other gate.']] });
  ex('g3', 1, 'XOR and XNOR', '7486 7404', 'A B', "P:A⊕B Q:XNOR", {
    aim: 'Check XOR, then make XNOR by turning it over.', refs: [['xor', 0], ['xor', 1]],
    parts: [['Wire the XOR gate', 'A and B go to pins 1 and 2 of the 7486.', 'A-u1.1 B-u1.2 u1.3-P'], ['Turn it over for XNOR', 'The XOR output goes through one NOT gate of the 7404.', 'u1.3-u2.1 u2.2-Q']],
    viva: [['When is XOR 1?', 'When the two inputs are different.'], ['When is XNOR 1?', 'When the two inputs are equal.']] });

  /* 2 */
  ex('n1', 2, 'NOT, AND, OR, NOR from NAND', '7400 7400', 'A B', "N:A' P:AB Q:A+B R:(A+B)'", {
    aim: 'Make four gates with nothing but NAND gates.', refs: [['universal', 1], ['universal', 2], ['universal', 3]],
    parts: [['NOT: join both inputs', "(AA)' is A'.", 'A-u1.1 A-u1.2 u1.3-N'], ['AND: NAND, then NOT', 'The second gate turns the first one over.', 'A-u1.4 B-u1.5 u1.6-u1.9 u1.6-u1.10 u1.8-P'], ['OR: turn both inputs over', "(A'B')' is A + B.", 'B-u1.12 B-u1.13 u1.3-u2.1 u1.11-u2.2 u2.3-Q'], ['NOR: OR, then NOT', 'One more gate turns the OR over.', 'u2.3-u2.4 u2.3-u2.5 u2.6-R']],
    viva: [['Gates for OR?', 'Three NAND gates: two to turn A and B over, and one to join them.'], ['Why NAND only?', 'One type of IC is easier to buy, and spare gates get used.']] });
  ex('n2', 2, 'XOR and XNOR from NAND', '7400 7400', 'A B', 'P:A⊕B Q:XNOR', {
    aim: 'Make XOR with four NAND gates, and XNOR with one more.', refs: [['universal', 4]],
    parts: [['First NAND gate', 'It joins A and B.', 'A-u1.1 B-u1.2'], ['Two gates in the middle', 'Each one takes one input and the first output.', 'A-u1.4 u1.3-u1.5 u1.3-u1.9 B-u1.10'], ['The last gate gives XOR', 'It joins the two middle outputs.', 'u1.6-u1.12 u1.8-u1.13 u1.11-P'], ['XNOR: turn it over', 'A fifth NAND gate works as NOT.', 'u1.11-u2.1 u1.11-u2.2 u2.3-Q']],
    viva: [['Gates for XOR?', 'Four NAND gates, exactly one 7400.']] });
  ex('r1', 2, 'NOT, OR, AND, NAND from NOR', '7402 7402', 'A B', "N:A' Q:A+B P:AB R:(AB)'", {
    aim: 'Make four gates with nothing but NOR gates.', refs: [['universal', 5], ['universal', 6], ['universal', 7]],
    parts: [['NOT: join both inputs', "(A + A)' is A'.", 'A-u1.2 A-u1.3 u1.1-N'], ['OR: NOR, then NOT', 'The second gate turns the first one over.', 'A-u1.5 B-u1.6 u1.4-u1.8 u1.4-u1.9 u1.10-Q'], ['AND: turn both inputs over', "(A' + B')' is AB.", 'B-u1.11 B-u1.12 u1.1-u2.2 u1.13-u2.3 u2.1-P'], ['NAND: AND, then NOT', 'One more gate turns the AND over.', 'u2.1-u2.5 u2.1-u2.6 u2.4-R']],
    tips: [['7402 pins', 'The output of every 7402 gate is on the other side: 1, 4, 10 and 13.']], viva: [['Gates for AND?', 'Three NOR gates.']] });
  ex('r2', 2, 'XNOR and XOR from NOR', '7402 7402', 'A B', 'Q:XNOR P:A⊕B', {
    aim: 'Make XNOR with four NOR gates, and XOR with one more.', refs: [['xor', 1]],
    parts: [['First NOR gate', 'It joins A and B.', 'A-u1.2 B-u1.3'], ['Two gates in the middle', 'Each one takes one input and the first output.', 'A-u1.5 u1.1-u1.6 u1.1-u1.8 B-u1.9'], ['The last gate gives XNOR', 'It joins the two middle outputs.', 'u1.4-u1.11 u1.10-u1.12 u1.13-Q'], ['XOR: turn it over', 'A fifth NOR gate works as NOT.', 'u1.13-u2.2 u1.13-u2.3 u2.1-P']],
    viva: [['Same shape?', 'Four NANDs in this shape give XOR. Four NORs give XNOR.']] });

  /* 3 */
  ex('fa', 3, 'Full adder, logic gates', '7486 7408 7432', 'A B C:Ci', 'S:Sum K:Co', {
    aim: 'Add three bits and get a sum and a carry.', refs: [['adders', 0], ['adders', 2], ['adders', 6]],
    parts: [['A ⊕ B', 'The first XOR gate adds A and B.', 'A-u1.1 B-u1.2'], ['Sum = A ⊕ B ⊕ Ci', 'The second XOR gate adds the carry in.', 'u1.3-u1.4 C-u1.5 u1.6-S'], ['Two AND gates find the carries', 'One is AB. The other is Ci with A ⊕ B.', 'A-u2.1 B-u2.2 u1.3-u2.4 C-u2.5'], ['Co: join them with OR', 'Either carry makes the carry out 1.', 'u2.3-u3.1 u2.6-u3.2 u3.3-K']],
    viva: [['Half or full?', 'A half adder adds two bits. A full adder also adds a carry in.'], ['1 + 1 + 1?', 'It is 3, so the sum is 1 and the carry is 1.']] });
  ex('fan', 3, 'Full adder, NAND gates', '7400 7400 7400', 'A B C:Ci', 'S:Sum K:Co', {
    aim: 'Build the full adder with nine NAND gates.', refs: [['adders', 2], ['universal', 4]],
    parts: [['A ⊕ B with four NANDs', 'This is the XOR you know, on the first 7400.', 'A-u1.1 B-u1.2 A-u1.4 u1.3-u1.5 u1.3-u1.9 B-u1.10 u1.6-u1.12 u1.8-u1.13'], ['Start the second XOR', 'The result meets the carry in on the second 7400.', 'u1.11-u2.1 C-u2.2'], ['Finish the sum', 'The same shape again gives A ⊕ B ⊕ Ci.', 'u1.11-u2.4 u2.3-u2.5 u2.3-u2.9 C-u2.10 u2.6-u2.12 u2.8-u2.13 u2.11-S'], ['Co needs one more NAND', 'It joins the first gate of both XORs.', 'u1.3-u3.1 u2.3-u3.2 u3.3-K']],
    viva: [['How many gates?', 'Nine NAND gates, so three 7400 ICs with three gates left over.']] });
  ex('fs', 3, 'Full subtractor, logic gates', '7486 7408 7432', 'A B C:Bi', 'D:Diff K:Bo', {
    aim: 'Subtract B and a borrow from A.', refs: [['subtract', 0], ['subtract', 3], ['subtract', 6]],
    parts: [['A ⊕ B', 'The first XOR gate compares A and B.', 'A-u1.1 B-u1.2'], ['Difference = A ⊕ B ⊕ Bi', 'It is the same as the sum of an adder.', 'u1.3-u1.4 C-u1.5 u1.6-D'], ["Make A' and (A ⊕ B)'", 'An XOR gate with one input at 1 works as NOT, so no 7404 is needed.', 'A-u1.9 vcc-u1.10 u1.3-u1.12 vcc-u1.13'], ['Two AND gates find the borrows', "One is A'B. The other is Bi with (A ⊕ B)'.", 'u1.8-u2.1 B-u2.2 u1.11-u2.4 C-u2.5'], ['Bo: join them with OR', 'Either one makes a borrow.', 'u2.3-u3.1 u2.6-u3.2 u3.3-K']],
    viva: [['Bo of 0 − 1?', 'It is 1. The difference is 1 with a borrow.'], ['Adder or subtractor?', 'Only the A into the carry part changes: it is turned over.']] });
  ex('fsn', 3, 'Full subtractor, NAND gates', '7400 7400 7400', 'A B C:Bi', 'D:Diff K:Bo', {
    aim: 'Build the full subtractor with nine NAND gates.', refs: [['subtract', 3], ['universal', 4]],
    parts: [['A ⊕ B with four NANDs', 'The first 7400 makes an XOR.', 'A-u1.1 B-u1.2 A-u1.4 u1.3-u1.5 u1.3-u1.9 B-u1.10 u1.6-u1.12 u1.8-u1.13'], ['Start the second XOR', 'The result meets the borrow in.', 'u1.11-u2.1 C-u2.2'], ['Finish the difference', 'The second 7400 gives A ⊕ B ⊕ Bi.', 'u1.11-u2.4 u2.3-u2.5 u2.3-u2.9 C-u2.10 u2.6-u2.12 u2.8-u2.13 u2.11-D'], ['Bo needs one more NAND', "It joins pin 8 of both ICs. They already hold (A'B)' and its partner.", 'u1.8-u3.1 u2.8-u3.2 u3.3-K']],
    tips: [['Bo uses pin 8', 'The adder takes pin 3 of both ICs for its carry. The subtractor takes pin 8.']], viva: [['One wire apart?', 'Only the two wires into the last gate differ from the NAND full adder.']] });

  /* 4 */
  ex('as', 4, '4-bit adder-subtractor', '7483 7486', 'A3 A2 A1 A0 B3 B2 B1 B0 M', 'S3 S2 S1 S0 K:C4', {
    aim: 'Add when M = 0 and subtract when M = 1.', refs: [['parallel', 0], ['parallel', 7], ['parallel', 8]],
    parts: [['Bring in the number A', 'A goes straight to the 7483: pins 1, 3, 8 and 10.', 'A3-u1.1 A2-u1.3 A1-u1.8 A0-u1.10'], ['Send B to the XOR gates', 'Each bit of B gets its own gate.', 'B3-u2.1 B2-u2.4 B1-u2.9 B0-u2.12'], ['M goes to every XOR gate', 'With M = 1 each gate turns its bit over.', 'M-u2.2 M-u2.5 M-u2.10 M-u2.13'], ['Join the XOR outputs to the adder', 'They go to the B pins: 16, 4, 7 and 11.', 'u2.3-u1.16 u2.6-u1.4 u2.8-u1.7 u2.11-u1.11'], ['M is also the carry in', "This adds the 1 that makes the 2's complement.", 'M-u1.13'], ['Read the answer', 'S3 to S0 and the carry go to the LEDs.', 'u1.15-S3 u1.2-S2 u1.6-S1 u1.9-S0 u1.14-K']],
    show: ['A3=0 A2=1 A1=0 A0=1 B3=0 B2=0 B1=1 B0=1 M=0', 'A3=1 A2=0 A1=0 A0=1 B3=0 B2=1 B1=1 B0=0 M=0', 'A3=1 A2=1 A1=1 A0=1 B3=0 B2=0 B1=0 B0=1 M=0', 'A3=0 A2=1 A1=1 A0=1 B3=0 B2=0 B1=1 B0=0 M=1', 'A3=1 A2=0 A1=0 A0=0 B3=0 B2=0 B1=1 B0=1 M=1', 'A3=0 A2=0 A1=1 A0=0 B3=0 B2=1 B1=0 B0=1 M=1'],
    tips: [['7483 power', 'The 7483 is different: +5 V is pin 5 and ground is pin 12.']], viva: [['Why XOR?', "B ⊕ 0 is B, and B ⊕ 1 is B'. So M chooses."], ['C4 in subtraction?', 'C4 = 1 means the answer is positive. C4 = 0 means it is negative.']] });

  /* 5 */
  ex('c1', 5, '1-bit comparator', '7404 7408 7432', 'A B', 'G:A>B E:A=B L:A<B', {
    aim: 'Show whether A is greater than, equal to or less than B.', refs: [['compare', 0], ['compare', 1], ['compare', 2]],
    parts: [["Make A' and B'", 'Two gates of the 7404.', 'A-u1.1 B-u1.3'], ["A > B is AB'", 'This is 1 only for A = 1 and B = 0.', 'A-u2.1 u1.4-u2.2 u2.3-G'], ["A < B is A'B", 'This is 1 only for A = 0 and B = 1.', 'u1.2-u2.4 B-u2.5 u2.6-L'], ['A = B is neither of them', 'OR joins the two answers and a NOT gate turns that over.', 'u2.3-u3.1 u2.6-u3.2 u3.3-u1.5 u1.6-E']],
    viva: [['Which gate is A = B?', 'XNOR. Here it is made from the other two outputs.']] });
  ex('c4', 5, '4-bit comparator, IC 7485', '7485', 'A3 A2 A1 A0 B3 B2 B1 B0', 'G:A>B E:A=B L:A<B', {
    aim: 'Compare two 4-bit numbers with one IC.', refs: [['compare', 4], ['compare', 7], ['compare', 8]],
    parts: [['Bring in the number A', 'A3 to A0 go to pins 15, 13, 12 and 10.', 'A3-u1.15 A2-u1.13 A1-u1.12 A0-u1.10'], ['Bring in the number B', 'B3 to B0 go to pins 1, 14, 11 and 9.', 'B3-u1.1 B2-u1.14 B1-u1.11 B0-u1.9'], ['Set the cascade inputs', 'With one IC, "equal" (pin 3) is 1 and pins 2 and 4 are 0.', 'vcc-u1.3 gnd-u1.2 gnd-u1.4'], ['Read the answer', 'Pins 5, 6 and 7 go to the LEDs.', 'u1.5-G u1.6-E u1.7-L']],
    show: ['A3=0 A2=0 A1=0 A0=0 B3=0 B2=0 B1=0 B0=0', 'A3=1 A2=0 A1=0 A0=1 B3=0 B2=1 B1=1 B0=1', 'A3=0 A2=1 A1=0 A0=1 B3=0 B2=1 B1=1 B0=0', 'A3=1 A2=1 A1=0 A0=0 B3=1 B2=1 B1=0 B0=0', 'A3=1 A2=0 A1=1 A0=1 B3=1 B2=0 B1=1 B0=0'],
    tips: [['Pins 2, 3 and 4', 'If these are left open, equal numbers give a wrong answer.']], viva: [['8-bit numbers?', 'Use two 7485 ICs. The outputs of the lower one go to pins 4, 3 and 2 of the higher one.']] });

  /* 6 */
  ex('m2', 6, '2 to 1 multiplexer', '7404 7408 7432', 'I0 I1 S', 'Y', {
    aim: 'Let S choose which input reaches Y.', refs: [['mux', 0]],
    parts: [["Make S'", 'One NOT gate.', 'S-u1.1'], ['The gate for I0', "It is open when S = 0, because S' is 1.", 'I0-u2.1 u1.2-u2.2'], ['The gate for I1', 'It is open when S = 1.', 'I1-u2.4 S-u2.5'], ['Join both with OR', "Y = S'I0 + S I1.", 'u2.3-u3.1 u2.6-u3.2 u3.3-Y']],
    viva: [['What is a mux?', 'A switch that sends one of many inputs to one output.']] });
  ex('m4', 6, '4 to 1 multiplexer', '7404 7411 7411 7432', 'I0 I1 I2 I3 S1 S0', 'Y', {
    aim: 'Let S1 and S0 choose one of four inputs.', refs: [['mux', 1], ['mux', 2], ['mux', 3]],
    parts: [["Make S1' and S0'", 'Two NOT gates.', 'S1-u1.1 S0-u1.3'], ['The gate for I0', "It opens when S1 S0 = 00, so it takes S1' and S0'.", 'I0-u2.1 u1.2-u2.2 u1.4-u2.13'], ['The gate for I1', "It opens when S1 S0 = 01.", 'I1-u2.3 u1.2-u2.4 S0-u2.5'], ['The gate for I2', 'It opens when S1 S0 = 10.', 'I2-u2.9 S1-u2.10 u1.4-u2.11'], ['The gate for I3', 'It opens when S1 S0 = 11. It is on the second 7411.', 'I3-u3.1 S1-u3.2 S0-u3.13'], ['Join all four with OR', 'Three OR gates work as one with four inputs.', 'u2.12-u4.1 u2.6-u4.2 u2.8-u4.4 u3.12-u4.5 u4.3-u4.9 u4.6-u4.10 u4.8-Y']],
    show: ['I0=1 I1=0 I2=0 I3=0 S1=0 S0=0', 'I0=0 I1=1 I2=0 I3=0 S1=0 S0=1', 'I0=0 I1=0 I2=1 I3=0 S1=1 S0=0', 'I0=0 I1=0 I2=0 I3=1 S1=1 S0=1', 'I0=1 I1=1 I2=0 I3=1 S1=1 S0=0'],
    tips: [['7411 pins', 'The third input of the first gate is pin 13, on the other side.']], viva: [['Select lines?', 'n select lines choose one of 2ⁿ inputs. Four inputs need two.']] });
  ex('dm', 6, '1 to 4 demultiplexer', '7404 7411 7411', 'D S1 S0', 'Y0 Y1 Y2 Y3', {
    aim: 'Send D to the output that S1 and S0 choose.', refs: [['mux', 4], ['mux', 5]],
    parts: [["Make S1' and S0'", 'Two NOT gates.', 'S1-u1.1 S0-u1.3'], ['Outputs Y0 and Y1', 'Both gates need S1 = 0.', 'D-u2.1 u1.2-u2.2 u1.4-u2.13 u2.12-Y0 D-u2.3 u1.2-u2.4 S0-u2.5 u2.6-Y1'], ['Outputs Y2 and Y3', 'Both gates need S1 = 1.', 'D-u2.9 S1-u2.10 u1.4-u2.11 u2.8-Y2 D-u3.1 S1-u3.2 S0-u3.13 u3.12-Y3']],
    viva: [['Demux or decoder?', 'With D fixed at 1 a demultiplexer is a decoder.']] });

  /* 7 */
  ex('s7', 7, 'BCD to 7-segment decoder', '7447', 'D C B A', 'a::da b::db c::dc d::dd e::de f::df g::dg', {
    aim: 'Show the digits 0 to 9 on the display.', refs: [['codes', 1], ['codes', 3], ['decoder', 5]],
    parts: [['Bring in the BCD digit', 'D is the 8, C the 4, B the 2 and A the 1.', 'D-u1.6 C-u1.2 B-u1.1 A-u1.7'], ['Switch the three controls off', "LT', BI' and RBI' work at 0, so they all go to +5 V.", 'vcc-u1.3 vcc-u1.4 vcc-u1.5'], ['Join segments a to d', 'They are pins 13, 12, 11 and 10.', 'u1.13-a u1.12-b u1.11-c u1.10-d'], ['Join segments e to g', 'They are pins 9, 15 and 14.', 'u1.9-e u1.15-f u1.14-g']],
    steps: Array.from({ length: 10 }, (_, i) => `D=${i >> 3 & 1} C=${i >> 2 & 1} B=${i >> 1 & 1} A=${i & 1}`),
    tips: [['Common anode', 'All the + sides are joined in the display, so a segment lights when its pin is 0.'], ['Check with LT', "Join LT' to ground for a moment. All seven segments must light."]], viva: [['7447 or 7448?', 'The 7447 works at 0, for a common anode display. The 7448 works at 1, for a common cathode one.'], ['10 to 15?', 'They are not BCD digits, so the display shows odd shapes.']] });

  /* 8 */
  ex('srn', 8, 'SR flip-flop, NAND gates', '7400', 'S R', "Q N:Q'", {
    aim: 'Store one bit with four NAND gates and a clock.', refs: [['latches', 4], ['latches', 5]],
    parts: [['Two gates let S and R in', 'They are open only while the clock is 1.', 'S-u1.1 clk-u1.2 clk-u1.4 R-u1.5'], ['Two gates hold the bit', 'Each output goes back to the input of the other gate.', 'u1.3-u1.9 u1.11-u1.10 u1.6-u1.13 u1.8-u1.12'], ['Show Q and Q\'', 'They are always opposite.', 'u1.8-Q u1.11-N']],
    steps: ['S=0 R=1 clk', 'S=0 R=0 clk', 'S=1 R=0 clk', 'S=0 R=0 clk', 'S=0 R=1 clk'],
    tips: [['S = R = 1', 'Do not use it. Both outputs become 1, and then the next state is not certain.']], viva: [['What is feedback?', 'An output that goes back to an input. It is what lets the circuit remember.']] });
  ex('srr', 8, 'SR latch, NOR gates', '7402', 'S R', "Q N:Q'", {
    aim: 'Store one bit with two NOR gates.', refs: [['latches', 0], ['latches', 1], ['latches', 3]],
    parts: [['The gate for Q', "R and Q' go in, and Q comes out on pin 1.", 'R-u1.2 u1.4-u1.3'], ["The gate for Q'", "S and Q go in, and Q' comes out on pin 4.", "S-u1.5 u1.1-u1.6"], ["Show Q and Q'", 'Set, reset and hold.', 'u1.1-Q u1.4-N']],
    steps: ['S=0 R=1', 'S=0 R=0', 'S=1 R=0', 'S=0 R=0', 'S=0 R=1'],
    tips: [['7402 pins', 'Pin 1 and pin 4 are outputs.']], viva: [['Latch or flip-flop?', 'A latch changes at any time. A flip-flop waits for a clock.']] });
  ex('jkn', 8, 'JK flip-flop, NAND gates', '7410 7400', 'J K', "Q N:Q'", {
    aim: 'Remove the forbidden input of the SR flip-flop.', refs: [['flipflops', 5], ['master', 0], ['master', 1]],
    parts: [['Two gates with three inputs', 'J and K go in together with the clock.', 'J-u1.1 clk-u1.2 K-u1.3 clk-u1.4'], ['Two gates hold the bit', 'This is the latch you know, on the 7400.', 'u1.12-u2.1 u2.6-u2.2 u1.6-u2.4 u2.3-u2.5'], ['Bring Q and Q\' back', "J meets Q', and K meets Q. So set works only from 0, and reset only from 1.", 'u2.6-u1.13 u2.3-u1.5'], ["Show Q and Q'", 'Try set, reset and hold.', 'u2.3-Q u2.6-N']],
    steps: ['J=0 K=1 clk', 'J=0 K=0 clk', 'J=1 K=0 clk', 'J=0 K=0 clk', 'J=0 K=1 clk'],
    tips: [['J = K = 1', 'While the clock is 1, Q keeps flipping. This is the race-around problem. Program 9 solves it.']], viva: [['Race-around?', 'With J = K = 1 and a long clock pulse, Q flips again and again.']] });

  /* 9 */
  ex('ms', 9, 'Master-slave JK, NAND gates', '7410 7400 7400', 'J K', "Q N:Q'", {
    aim: 'Stop the race: Q changes once for each clock.', refs: [['master', 2], ['master', 3], ['master', 4]],
    parts: [['The way in to the master', 'J and K go in with the clock.', 'J-u1.1 clk-u1.2 K-u1.3 clk-u1.4'], ['Turn the clock over', "The third gate of the 7410 makes CLK'.", 'clk-u1.9 clk-u1.10 clk-u1.11'], ['The master holds a bit', 'It listens while the clock is 1.', 'u1.12-u2.1 u2.6-u2.2 u1.6-u2.4 u2.3-u2.5'], ['The way in to the slave', "The slave listens to the master while CLK' is 1.", 'u2.3-u2.9 u1.8-u2.10 u2.6-u2.12 u1.8-u2.13'], ['The slave holds the output', 'It changes when the clock falls.', 'u2.8-u3.1 u3.6-u3.2 u2.11-u3.4 u3.3-u3.5'], ["Bring Q and Q' back, and show them", "Q' goes to the J gate and Q goes to the K gate.", 'u3.6-u1.13 u3.3-u1.5 u3.3-Q u3.6-N']],
    steps: ['J=0 K=1 clk', 'J=0 K=0 clk', 'J=1 K=0 clk', 'J=1 K=1 clk', 'J=1 K=1 clk', 'J=0 K=0 clk'],
    viva: [['When does Q change?', 'When the clock falls. Then the slave copies the master.'], ['How many NANDs?', 'Eight for the two latches and one to turn the clock over.']] });
  ex('jk', 9, 'JK flip-flop, IC 7476', '7476', "J K R:CLR'", "Q N:Q'", {
    aim: 'Check the ready-made master-slave JK flip-flop.', refs: [['flipflops', 5], ['flipflops', 8], ['flipflops', 10]], start: 'R=1',
    parts: [['Bring in J, K and the clock', 'J is pin 4, K is pin 16 and the clock is pin 1.', 'J-u1.4 K-u1.16 clk-u1.1'], ["PRE' to +5 V, CLR' to a switch", 'Both work at 0. The switch lets you start from 0.', 'vcc-u1.2 R-u1.3'], ["Show Q and Q'", 'They are pins 15 and 14.', 'u1.15-Q u1.14-N']],
    steps: ['R=0', 'R=1 J=1 K=0 clk', 'J=0 K=0 clk', 'J=0 K=1 clk', 'J=1 K=1 clk', 'J=1 K=1 clk'],
    tips: [['7476 power', '+5 V is pin 5 and ground is pin 13. Do not use the corners.']], viva: [['J = K = 1?', 'Q toggles: it flips once for each clock.']] });

  /* 10 */
  const SR = { tips: [['Two clocks', 'CLK1 (pin 9) shifts. CLK2 (pin 8) loads.'], ['7495 power', '+5 V is pin 14 and ground is pin 7.']] };
  ex('sipo', 10, 'SIPO: serial in, parallel out', '7495', 'D', 'QA QB QC QD', Object.assign({}, SR, {
    aim: 'Send in bits one by one and read all four at once.', refs: [['shift', 0], ['shift', 4]],
    parts: [['Serial data goes to pin 1', 'It enters at QA first.', 'D-u1.1'], ['MODE = 0 shifts', 'Ground on pin 6 chooses shifting. The load clock is not used.', 'gnd-u1.6 gnd-u1.8'], ['Clock on pin 9', 'Every pulse moves the bits one place.', 'clk-u1.9'], ['Read all four outputs', 'Pins 13, 12, 11 and 10.', 'u1.13-QA u1.12-QB u1.11-QC u1.10-QD']],
    steps: ['D=1 clk', 'D=0 clk', 'D=1 clk', 'D=1 clk', 'D=0 clk', 'D=0 clk'], viva: [['Clocks to fill it?', 'Four, one for each bit.']] }));
  ex('siso', 10, 'SISO: serial in, serial out', '7495', 'D', 'QD', Object.assign({}, SR, {
    aim: 'Send bits through and catch them at the end.', refs: [['shift', 1], ['shift', 9]],
    parts: [['Serial data goes to pin 1', 'One bit for each clock.', 'D-u1.1'], ['MODE = 0 shifts', 'Pins 6 and 8 go to ground.', 'gnd-u1.6 gnd-u1.8'], ['Clock on pin 9', 'Every pulse moves the bits one place.', 'clk-u1.9'], ['Read only QD', 'The last output is pin 10.', 'u1.10-QD']],
    steps: ['D=1 clk', 'D=0 clk', 'D=1 clk', 'D=1 clk', 'D=0 clk', 'D=0 clk', 'D=0 clk', 'D=0 clk'], viva: [['When does a bit come out?', 'It reaches QD with the fourth clock.']] }));
  ex('pipo', 10, 'PIPO: parallel in, parallel out', '7495', 'A B C D', 'QA QB QC QD', Object.assign({}, SR, {
    aim: 'Load four bits with one clock.', refs: [['shift', 6]],
    parts: [['Four data inputs', 'A to D are pins 2 to 5.', 'A-u1.2 B-u1.3 C-u1.4 D-u1.5'], ['MODE = 1 loads', '+5 V on pin 6 chooses loading.', 'vcc-u1.6'], ['Clock on pin 8', 'Loading uses CLK2.', 'clk-u1.8'], ['Read all four outputs', 'Pins 13, 12, 11 and 10.', 'u1.13-QA u1.12-QB u1.11-QC u1.10-QD']],
    steps: ['A=1 B=0 C=1 D=1 clk', 'A=0 B=1 C=1 D=0 clk', 'A=1 B=1 C=0 D=0', 'clk'], viva: [['How many clocks?', 'Only one, because all bits go in together.']] }));
  ex('piso', 10, 'PISO: parallel in, serial out', '7495', 'M A B C D', 'QD', Object.assign({}, SR, {
    aim: 'Load four bits, then send them out one by one.', refs: [['shift', 5], ['shift', 7]],
    parts: [['Four data inputs', 'A to D are pins 2 to 5.', 'A-u1.2 B-u1.3 C-u1.4 D-u1.5'], ['A switch for MODE', 'M = 1 loads and M = 0 shifts.', 'M-u1.6'], ['The clock goes to both clock pins', 'MODE decides which one counts.', 'clk-u1.8 clk-u1.9 gnd-u1.1'], ['Read only QD', 'D comes out first, then C, B and A.', 'u1.10-QD']],
    steps: ['M=1 A=1 B=0 C=1 D=1 clk', 'M=0 clk', 'clk', 'clk', 'clk'], viva: [['Which bit is first?', 'D, because it is nearest to the output.']] }));

  /* 11 */
  const count = (ic, top) => ({ L: `Counts 0 to ${top}` , tips: [["LOAD' and CLR", "LOAD' works at 0, but CLR works at 1."], ['The other clock', 'The clock you do not use must be 1. If it is 0, nothing counts.']] });
  const UPD = [['ud9u', '74192', 9, 'up'], ['ud9d', '74192', 9, 'down'], ['ud15u', '74193', 15, 'up'], ['ud15d', '74193', 15, 'down']];
  UPD.forEach(([id, ic, top, dir]) => {
    const up = dir === 'up', first = up ? top - 2 : 2, b = n => [3, 2, 1, 0].map((s, i) => `${'DCBA'[i]}=${n >> s & 1}`).join(' ');
    ex(id, 11, `IC ${ic}, count ${dir}`, ic, "D C B A L:LOAD' R:CLR", `Q3 Q2 Q1 Q0 K:${up ? "CO'" : "BO'"}`, {
      aim: `Load a number, then count ${dir} from it. The ${ic} counts from 0 to ${top}.`, refs: up ? [['ripple', 0], ['modn', 5]] : [['ripple', 7], ['sync', 9]], start: 'L=1',
      parts: [['The number to load', 'D C B A are pins 9, 10, 1 and 15.', 'D-u1.9 C-u1.10 B-u1.1 A-u1.15'], ["LOAD' and CLR", 'Pin 11 loads the number when it is 0. Pin 14 clears when it is 1.', 'L-u1.11 R-u1.14'], [`Clock the ${dir} input`, up ? 'The clock goes to UP, pin 5. DOWN, pin 4, stays at 1.' : 'The clock goes to DOWN, pin 4. UP, pin 5, stays at 1.', up ? 'clk-u1.5 vcc-u1.4' : 'clk-u1.4 vcc-u1.5'], ['Read the count', 'Q3 to Q0 are pins 7, 6, 2 and 3.', 'u1.7-Q3 u1.6-Q2 u1.2-Q1 u1.3-Q0'], [up ? 'The carry output' : 'The borrow output', `Pin ${up ? 12 : 13} goes to 0 when the count is at the end. It can drive the next IC.`, `u1.${up ? 12 : 13}-K`]],
      steps: ['R=1', 'R=0', `${b(first)} L=0`, 'L=1 clk', 'clk', 'clk', 'clk'], tips: count(ic, top).tips,
      viva: [['Programmable?', 'You choose the number where the count starts.'], ['74192 or 74193?', 'The 74192 counts 0 to 9. The 74193 counts 0 to 15.']] });
  });

  /* 12 */
  ex('ringc', 12, 'Ring counter', '7495', 'M', 'QA QB QC QD', {
    aim: 'Send a single 1 round four outputs.', refs: [['ring', 0], ['ring', 1]],
    parts: [['The number to load: 1000', 'A goes to +5 V. B, C and D go to ground.', 'vcc-u1.2 gnd-u1.3 gnd-u1.4 gnd-u1.5'], ['A switch for MODE', 'M = 1 loads 1000. M = 0 lets it turn.', 'M-u1.6'], ['QD goes back to the serial input', 'The bit that leaves comes in again.', 'u1.10-u1.1'], ['The clock goes to both clock pins', 'Pins 8 and 9.', 'clk-u1.8 clk-u1.9'], ['Read the outputs', 'Pins 13, 12, 11 and 10.', 'u1.13-QA u1.12-QB u1.11-QC u1.10-QD']],
    steps: ['M=1 clk', 'M=0 clk', 'clk', 'clk', 'clk'], tips: [['Load first', 'Without a 1 inside, there is nothing to send round.']], viva: [['How many states?', 'n flip-flops give n states. Here it is 4.']] });
  ex('john', 12, 'Johnson counter', '7495 7404', 'M', 'QA QB QC QD', {
    aim: 'Feed the opposite of the last bit back.', refs: [['ring', 3], ['ring', 5], ['ring', 7]],
    parts: [['The number to load: 0000', 'A, B, C and D go to ground.', 'gnd-u1.2 gnd-u1.3 gnd-u1.4 gnd-u1.5'], ['A switch for MODE', 'M = 1 loads 0000. M = 0 lets it run.', 'M-u1.6'], ['QD goes back through a NOT gate', 'This is the only change from the ring counter.', 'u1.10-u2.1 u2.2-u1.1'], ['The clock goes to both clock pins', 'Pins 8 and 9.', 'clk-u1.8 clk-u1.9'], ['Read the outputs', 'Pins 13, 12, 11 and 10.', 'u1.13-QA u1.12-QB u1.11-QC u1.10-QD']],
    steps: ['M=1 clk', 'M=0 clk', 'clk', 'clk', 'clk', 'clk', 'clk', 'clk', 'clk'], viva: [['How many states?', 'n flip-flops give 2n states. Here it is 8.'], ['Ring or Johnson?', 'A Johnson counter sends back QD\', so it has twice as many states.']] });

  const get = id => list.find(q => q.id === id);
  Object.assign(T, { PROGRAMS, WORK: list, work: get });
  if (typeof module !== 'undefined') module.exports = T;
})(typeof self !== 'undefined' ? self : globalThis);
