/* The full course, modules 3 to 5: circuits, memory, registers and counters. See course.js. */
(function (root) {
  'use strict';
  const S = root.KS || require('./course.js'), { T, W, O } = S;
  const { range, bit, sw, lamp, box, gate, str, cycle, work, tour, table, waves, circ, end, adding, rem, m3, m4, on, plan, XS } = S.lib;

  /* ================= Module 3 ================= */
  plan('design', [0,
    tour('What combinational means', [['No memory', 'The output depends only on the inputs right now.'], ['No loops', 'No output goes back to an input.'], ['Any function', 'A truth table describes it completely.']]),
    1, 2, work('Example 2: a burglar alarm', [['S: system on', 'First, name the inputs.'], ['D: door, W: window', '1 means open.'], ['Ring if S and (D or W)', 'Say in words when the output is 1.'], ['F = S(D + W)', 'Here the words give the expression directly.']]),
    circ('The alarm circuit', 'Try opening the door while the system is off.', { D: 1, W: 0, S: 0 }, P => { const g = gate('g', 2.4, -.72, 'OR', [P.D, P.W], { mx: [1.1, 1.1] }), h = gate('h', 4.7, .4, 'AND', [g.o, P.S], { mx: [3.7, 3.7] }); return [g.e, h.e, end(h, 6.8, 'alarm')]; }, ['set off the alarm', s => s.S && (s.D || s.W)]),
    table('Example 3: BCD to Excess-3', 'Four inputs and four outputs. Each output is a function of its own.', ['ABCD', 'WXYZ'], XS.map(r => [r[1], r[2]]), { ms: 1200, cw: 2.2 }),
    ['One map for each output', 'This is W. The codes 10 to 15 are Xs. W = A + BC + BD.', m4('5-9', ['A', 'BC', 'BD'], { xs: '10-15' })], ['The map for Y', "Y = CD + C'D', which is an XNOR.", m4('0,3,4,7,8', ["C'D'", 'CD'], { xs: '10-15' })], ['The map for Z', "Z = D'. One NOT gate is enough.", m4('0,2,4,6,8', ["D'"], { xs: '10-15' })],
    tour('Before you build it', [['Test', 'Go through the truth table row by row.'], ['Cost', 'Count the gates and the inputs. Can two outputs share a gate?'], ['Delay', 'The longest path from input to output sets the speed.']]),
    rem(['Words first', 'Say what each 0 and 1 means.'], ['One map each', 'Every output has its own K-map.'], ['Xs', 'Inputs that never happen make the circuit smaller.'])]);
  plan('adders', [
    table('Adding two bits', 'There are only four cases. In the last one the answer needs two digits.', ['A + B', 'Carry', 'Sum'], [['0 + 0', '0', '0'], ['0 + 1', '0', '1'], ['1 + 0', '0', '1'], ['1 + 1', '1', '0']], { s: .46 }),
    0, 1, ['The map for S', 'No two 1s are neighbours, so nothing joins. This pattern is XOR: A ⊕ B ⊕ C.', m3('1,2,4,7', ["A'B'C", "A'BC'", "AB'C'", 'ABC'])], ['The map for the carry', 'Three pairs that share cell 7. Co = AB + AC + BC, where C is the carry in.', m3('3,5,6,7', ['AB', 'AC', 'BC'])],
    work('A shorter way to the carry', [["A'BC + AB'C + ABC' + ABC", 'The four rows with carry 1.'], ["C(A'B + AB') + AB(C' + C)", 'Take out what they share.'], ['C(A ⊕ B) + AB', 'A ⊕ B is already there, from the sum. It can be shared.']]),
    2, work('The case 1 + 1 + 1', [['A ⊕ B = 0', 'The first half adder gives sum 0 and carry 1.'], ['0 ⊕ Ci = 1', 'The second one adds the carry in: sum 1, carry 0.'], ['Co = 1 + 0 = 1', 'The OR gate joins the two carries.'], ['11 = 3', 'Carry 1 and sum 1.']]),
    table('Half and full side by side', 'A full adder is needed for every column except the first.', ['', 'Half', 'Full'], [['Inputs', '2', '3'], ['Outputs', '2', '2'], ['Gates', '2', '5'], ['Largest sum', '10', '11']]),
    waves('A half adder over time', 'S follows A ⊕ B, and C follows AB.', [['A', [0, 1, 0, 1, 1, 0, 1, 1]], ['B', [0, 0, 1, 1, 0, 1, 1, 0]], ['S', [0, 1, 1, 0, 1, 1, 0, 1]], ['C', [0, 0, 0, 1, 0, 0, 1, 0]]]),
    rem(['Half adder', 'S = A ⊕ B and C = AB.'], ['Full adder', 'S = A ⊕ B ⊕ Ci.'], ['Carry', 'Co = AB + Ci(A ⊕ B): 1 when two or more inputs are 1.'])]);
  plan('subtract', [
    table('Subtracting two bits', 'Only 0 − 1 needs help. It borrows a 1 from the next column.', ['A − B', 'Borrow', 'Difference'], [['0 − 0', '0', '0'], ['0 − 1', '1', '1'], ['1 − 0', '0', '1'], ['1 − 1', '0', '0']], { s: .46 }),
    0, work('What borrowing means', [['0 − 1', 'We cannot take 1 from 0.'], ['10 − 1', 'Borrow from the next column. In binary, that adds 2 here.'], ['= 1', '2 − 1 = 1, and the next column must pay back the borrow.']]),
    1, ['The map for the borrow', "Bo = A'B + A'C + BC, where C is the borrow in.", m3('1,2,3,7', ["A'B", "A'C", 'BC'])], ['The map for D', 'It is the same chessboard as in the adder: A ⊕ B ⊕ C.', m3('1,2,4,7', ["A'B'C", "A'BC'", "AB'C'", 'ABC'])],
    2, work('Where Bo comes from', [["A'B'C + A'BC' + A'BC + ABC", 'The four rows with borrow 1.'], ["A'B(C' + C) + C(A'B' + AB)", 'Take out what they share.'], ["A'B + C(A ⊕ B)'", 'The bracket is the XNOR of A and B.']]),
    table('Adder and subtractor', "The only difference is the A that turns into A'.", ['', 'Adder', 'Subtractor'], [['Result', 'A ⊕ B ⊕ C', 'A ⊕ B ⊕ C'], ['Half', 'AB', "A'B"], ['Full', 'AB + C(A ⊕ B)', "A'B + C(A ⊕ B)'"]]),
    work('A longer example: 1010 − 0011', [['0 − 1 = 1, borrow 1', 'Start with the last column.'], ['1 − 1 − 1 = 1, borrow 1', 'Take away the bit and the borrow.'], ['0 − 0 − 1 = 1, borrow 1', 'Borrow again.'], ['1 − 0 − 1 = 0', 'Pay back the last borrow.'], ['0111', '10 − 3 = 7.']]),
    tour('Do we need subtractors?', [['Special chips', 'A chain of full subtractors works well.'], ['Usual way', "Most computers add the 2's complement, so one adder does both jobs."]]),
    rem(['Difference', 'D = A ⊕ B ⊕ Bi, the same as the sum.'], ['Half borrow', "Bo = A'B."], ['Full borrow', "Bo = A'B + Bi(A ⊕ B)'."])]);
  plan('parallel', [0, adding('A full example: 11 + 6', 'Each column adds two bits and the carry from its right.', 11, 6, 4), 2,
    work('How slow is a ripple adder?', [['1 full adder: 2 gates', 'A carry passes through about two gates in each stage.'], ['4 bits: 8 gates', 'Every stage waits for the one before.'], ['32 bits: 64 gates', 'The wait grows with the number of bits.']]),
    tour('Look ahead instead of waiting', [['G = AB', 'Generate: this column makes a carry by itself.'], ['P = A ⊕ B', 'Propagate: this column passes on a carry that comes in.']]),
    circ('G and P for one column', 'G does not need the carry in, so it is known at once.', { A: 1, B: 0, C: 0 }, P => { const p = gate('p', 2.4, -1.2, 'XOR', [P.A, P.B], { mx: [1, 1.3] }), g = gate('g', 2.4, .5, 'AND', [P.A, P.B], { mx: [1, 1.3] }), h = gate('h', 4.7, 1.3, 'AND', [p.o, P.C], { mx: [3.6, 1.3] }), o = gate('o', 6.8, .6, 'OR', [g.o, h.o], { mx: [5.8, 5.8] }); return [p.e, g.e, h.e, o.e, end(o, 8.7, 'carry')]; }, ['pass a carry through', s => s.C && s.A !== s.B]),
    work('All carries at the same time', [['C1 = G0 + P0C0', 'The carry of the first column.'], ['C2 = G1 + P1C1', 'The second one needs C1.'], ['C2 = G1 + P1G0 + P1P0C0', 'Put C1 in. Now only the inputs are needed.'], ['2 gates for any carry', 'No column waits for another. It costs more gates.']]),
    1, work('Why M = 1 subtracts', [["B ⊕ 1 = B'", 'XOR with 1 flips every bit of B.'], ['C0 = M = 1', 'The first carry adds 1.'], ["A + B' + 1", "That is A plus the 2's complement of B."], ['A − B', 'One circuit does both jobs.']]),
    work('Find an overflow', [['0110 + 0011 = 1001', '6 + 3 reads as −7.'], ['C3 = 1, C4 = 0', 'Look at the last two carries.'], ['V = C3 ⊕ C4 = 1', 'If they differ, the answer does not fit.']]),
    rem(['Ripple', 'Simple, but every carry has to travel.'], ['Look-ahead', 'G and P give all carries at once.'], ['M', '0 adds and 1 subtracts.'], ['Overflow', 'The last two carries differ.'])]);
  plan('bcdadder', [
    work('Why 6?', [['4 bits: 16 codes', 'From 0000 to 1111.'], ['BCD uses 10', 'From 0000 to 1001.'], ['16 − 10 = 6', 'Six codes are skipped. Adding 6 jumps over them.']]),
    0, work('No correction: 4 + 3', [['0100 + 0011', 'Add as usual.'], ['0111', '7 is a digit, so this is the answer.']]),
    work('With correction: 8 + 5', [['1000 + 0101', 'Add as usual.'], ['1101', '13 is not a BCD digit.'], ['1101 + 0110', 'Add 6.'], ['1 0011', 'Carry 1 and digit 3: that is 13.']]),
    work('When a carry comes out: 9 + 8', [['1001 + 1000', 'Add as usual.'], ['1 0001', 'It looks like 11, but the sum is 17.'], ['0001 + 0110', 'A carry also means: add 6.'], ['1 0111', '17 in BCD.']]),
    ['Which sums are too big?', 'On a map of the four sum bits, the cells 10 to 15 give AB + AC, which means Z8Z4 + Z8Z2.', m4('10-15', ['AB', 'AC'])], 1,
    table('Sums from 8 to 15', 'From 10 on, the corrected code is 6 higher.', ['Sum', 'Binary', 'BCD'], range(8).map(i => [i + 8, str(i + 8, 4), i + 8 > 9 ? '1 ' + str(i - 2, 4) : str(i + 8, 4)])),
    tour('The parts of a BCD adder', [['Adder 1', 'A 4-bit adder adds the two digits in binary.'], ['Test', 'Two ANDs and an OR find sums above 9.'], ['Adder 2', 'A second 4-bit adder adds 0110 or 0000.']]),
    work('Two digits: 27 + 58', [['7 + 8 = 15', 'Start with the ones.'], ['15 + 6 → 1 0101', 'Write 5 and carry 1.'], ['2 + 5 + 1 = 8', 'The tens with the carry. No correction is needed.'], ['1000 0101 = 85', 'One BCD adder for each digit.']]),
    rem(['Up to 9', 'Leave the sum as it is.'], ['Above 9', 'Add 6.'], ['The test', 'C = K + Z8Z4 + Z8Z2.'])]);
  const Y4 = i => -1.8 + i * 1.2;
  const two = (title, text, ini, names, goal) => circ(title, text, ini, P => { const [a, b, s] = names, n = gate('n', 1.9, .1, 'NOT', [P[s]], { mx: [.9] }), g = gate('g', 4.2, -1.1, 'AND', [P[a], n.o], { mx: [1.2, 3.2] }), h = gate('h', 4.2, 1.1, 'AND', [P[b], P[s]], { mx: [1.2, .9] }), o = gate('o', 6.4, 0, 'OR', [g.o, h.o], { mx: [5.4, 5.4] }); return [n.e, g.e, h.e, o.e, end(o, 8.4, 'Out')]; }, goal);
  plan('mux', [
    two('The smallest one: 2 to 1', "Out = S'A + SB. One select bit chooses between two inputs.", { A: 1, B: 0, S: 0 }, ['A', 'B', 'S'], ['send a 1 from B to the output', on('B', 'S')]),
    0, work('The equation of a 4 to 1 mux', [["S1'S0' I0", 'Select 00 passes I0.'], ["S1'S0 I1", 'Select 01 passes I1.'], ["S1 S0' I2", 'Select 10 passes I2.'], ['S1 S0 I3', 'Select 11 passes I3.'], ['Y = all four, ORed', 'Only one of them can be 1 at a time.']]),
    table('How many select bits?', 'n select bits choose one of 2ⁿ inputs.', ['Mux', 'Select bits'], [['2 to 1', '1'], ['4 to 1', '2'], ['8 to 1', '3'], ['16 to 1', '4']]),
    1, table('Outputs of a demultiplexer', 'D appears on one line only.', ['S1 S0', 'Y0', 'Y1', 'Y2', 'Y3'], [['0 0', 'D', '0', '0', '0'], ['0 1', '0', 'D', '0', '0'], ['1 0', '0', '0', 'D', '0'], ['1 1', '0', '0', '0', 'D']]),
    2, work('Three letters on a 4 to 1 mux', [['F = Σm(3,5,6,7)', 'The vote of three.'], ['A, B → select', 'The third letter C goes to the data inputs.'], ['AB = 00: rows 0, 1 → 0', 'Both rows are 0.'], ['01: rows 2, 3 → C', 'F is 0 and then 1, just like C.'], ['10: rows 4, 5 → C', 'The same again.'], ['11: rows 6, 7 → 1', 'Both rows are 1.']]),
    ['The vote of three on a mux', s => `A and B choose input ${s.A * 2 + s.B}. The data inputs are 0, C, C and 1.`, { in: { A: 1, B: 0, C: 0 }, goal: ['light the lamp', s => s.A + s.B + s.C > 1], v: s => { const k = s.A * 2 + s.B, d = [0, s.C, s.C, 1]; return [d.map((v, i) => [bit('i' + i, 0, Y4(i), v, { sub: ['0', 'C', 'C', '1'][i], side: 'l', tap: i % 3 ? 'C' : undefined }), W('w' + i, [[.45, Y4(i)], [2.3, Y4(i)]], v && i === k)]), box('m', 3.2, 0, 1.8, 4.6, 'MUX', { z: .3, s: .4 }), W('n', [[2.3, Y4(k)], [4.1, 0]], d[k], { lift: .5 }), W('o', [[4.1, 0], [5.4, 0]], d[k]), lamp('Y', 5.9, 0, d[k], 'F', { side: 'b' }), bit('sa', 2.75, 3.1, s.A, { w: .8, h: .8, s: .5, tap: 'A', sub: 'A', side: 'b' }), bit('sb', 3.65, 3.1, s.B, { w: .8, h: .8, s: .5, tap: 'B', sub: 'B', side: 'b' })]; } }],
    work('8 to 1 from two 4 to 1', [['I0 to I3 → mux 1', 'The first four inputs.'], ['I4 to I7 → mux 2', 'The other four.'], ['S1 S0 to both', 'They choose inside each half.'], ['S2 → a 2 to 1 mux', 'The top bit chooses the half.']]),
    tour('Where they are used', [['Data bus', 'Many registers share one set of wires.'], ['Telephone', 'Many calls share one line, each in its own time slot.'], ['Processor', 'Muxes choose what goes into the arithmetic unit.']]),
    rem(['Mux', 'Many in, one out.'], ['Demux', 'One in, many out.'], ['2ⁿ', 'n select bits for 2ⁿ lines.'], ['Function', 'A mux can hold a truth table.'])]);
  const D3 = s => s.A * 4 + s.B * 2 + s.C;
  plan('decoder', [0,
    ['An enable input switches it on', s => s.E ? `E is 1, so line ${s.A * 2 + s.B} is on.` : 'E is 0, so every output is 0.', { in: { A: 0, B: 1, E: 0 }, goal: ['turn on line 3', on('A', 'B', 'E')], v: s => { const k = s.A * 2 + s.B; return [sw(s, 'A', 0, -1.3), sw(s, 'B', 0, 0), sw(s, 'E', 0, 1.3, { c: s.E ? 'g1' : '0' }), W('wa', [[.45, -1.3], [1.7, -1.3]], s.A), W('wb', [[.45, 0], [1.7, 0]], s.B), W('we', [[.45, 1.3], [1.7, 1.3]], s.E), box('m', 2.7, 0, 2, 4.6, '2 to 4', { s: .4 }), range(4).map(i => [W('o' + i, [[3.7, Y4(i)], [5, Y4(i)]], s.E && i === k), lamp('Y' + i, 5.5, Y4(i), +!!(s.E && i === k), 'Y' + i)])]; } }],
    ['A 3 to 8 decoder', s => `The inputs say ${D3(s)}, so only output ${D3(s)} is on.`, { in: { A: 1, B: 0, C: 1 }, goal: ['turn on output 6', s => D3(s) === 6], v: s => { const k = D3(s); return [['A', 'B', 'C'].map((n, i) => [sw(s, n, 0, (i - 1) * 1.4), W('w' + n, [[.45, (i - 1) * 1.4], [1.7, (i - 1) * 1.4]], s[n])]), box('m', 2.6, 0, 1.8, 5.4, '3 to 8', { s: .36 }), range(8).map(i => { const y = -2.38 + i * .68; return [W('o' + i, [[3.5, y], [4.6, y]], i === k), lamp('Y' + i, 5, y, +(i === k), 'Y' + i, { w: .6, h: .6, s: .38 })]; })]; } }],
    1, work('A full adder from one decoder', [['S = Σm(1,2,4,7)', 'Write each output as minterms.'], ['Co = Σm(3,5,6,7)', 'Both use the same three inputs.'], ['1 decoder + 2 ORs', 'One 3 to 8 decoder makes all the minterms. Each OR collects its own.']]),
    tour('The 7-segment display', [['Input', 'One BCD digit, four bits.'], ['Decoder', 'It works out which of the seven bars to light.'], ['Output', 'Seven wires, a to g. For 8 all of them are on, and for 1 only b and c.']]),
    2, table('Truth table of a priority encoder', 'X means that input is ignored, because a higher one is already 1.', ['D3 D2 D1 D0', 'A1 A0', 'Valid'], [['0 0 0 0', 'X X', '0'], ['0 0 0 1', '0 0', '1'], ['0 0 1 X', '0 1', '1'], ['0 1 X X', '1 0', '1'], ['1 X X X', '1 1', '1']]),
    work('Its equations', [['V = D3 + D2 + D1 + D0', 'Valid if any input is 1.'], ['A1 = D3 + D2', 'The first bit is 1 for lines 2 and 3.'], ["A0 = D3 + D2'D1", 'The second bit is 1 for line 3, or for line 1 if line 2 is off.']]),
    tour('Same box, other name', [['Decoder', 'E is always 1, and the inputs choose a line.'], ['Demux', 'Put data on E, and the same circuit sends it to the chosen line.']]),
    tour('Where they are used', [['Memory', 'A decoder picks one row out of thousands.'], ['Keyboard', 'An encoder turns a key into a number.'], ['Interrupts', 'A priority encoder answers the most urgent request first.']]),
    rem(['Decoder', 'n inputs, 2ⁿ outputs, and one of them is on.'], ['Minterms', 'Each decoder output is a minterm.'], ['Encoder', '2ⁿ inputs, n outputs.'], ['Priority', 'The highest input wins.'])]);
  plan('compare', [0, 1,
    work('Where the equations come from', [['A > B: only A = 1, B = 0', 'One row, so one minterm.'], ["G = AB'", 'A is 1 and B is 0.'], ["L = A'B", 'The same with A and B swapped.'], ["E = AB + A'B'", 'Both 1 or both 0: XNOR.']]),
    work('Save a gate', [["E = (G + L)'", 'If it is neither bigger nor smaller, it is equal.'], ['1 NOR gate', 'G and L are already there, so one NOR takes the place of the XNOR.']]),
    work('Two bits: look at the first one', [['A1 ≠ B1', 'The first bits already decide it.'], ['A1 = B1', 'Then the second bits decide.'], ["G = A1B1' + E1·A0B0'", 'E1 is the XNOR of the first bits.']]),
    ['A 2-bit comparator', s => { const a = s.A1 * 2 + s.A0, b = s.B1 * 2 + s.B0; return `A is ${a} and B is ${b}, so ${a > b ? 'A > B' : a < b ? 'A < B' : 'A = B'}. Tap the bits.`; }, { in: { A1: 1, A0: 0, B1: 0, B0: 1 }, goal: ['make A = B = 3', on('A1', 'A0', 'B1', 'B0')], v: s => { const a = s.A1 * 2 + s.A0, b = s.B1 * 2 + s.B0; return [['A1', 'A0', 'B1', 'B0'].map((n, i) => bit('i' + n, (i % 2) * 1.05, (i >> 1) * 2 - 1, s[n], { tap: n, sub: n, side: 'b', s: .6 })), W('wa', [[1.5, -1], [2.8, -1]], a > 0), W('wb', [[1.5, 1], [2.8, 1]], b > 0), box('m', 3.9, 0, 2.2, 3.8, 'Compare', { s: .42 }), [[a > b, 'A > B'], [a === b, 'A = B'], [a < b, 'A < B']].map(([v, n], i) => [W('o' + i, [[5, (i - 1) * 1.3], [6.2, (i - 1) * 1.3]], v), lamp('L' + i, 6.7, (i - 1) * 1.3, +v, n)])]; } }],
    ['The same on a K-map', "A and B are the bits of the first number, C and D those of the second. First > second: AC' + BC'D' + ABD'.", m4('4,8,9,12,13,14', ["AC'", "BC'D'", "ABD'"])],
    work('Four bits by hand: 1011 and 1001', [['1 = 1', 'Compare the first bits. They are equal, so go on.'], ['0 = 0', 'Equal again.'], ['1 > 0', 'Here they differ. This decides it.'], ['1011 > 1001', 'The last bits no longer matter.']]),
    tour('Longer numbers', [['7485 chip', 'It compares two 4-bit numbers.'], ['Cascade', 'Its extra inputs take the result of the lower four bits, so two chips compare eight bits.'], ['Subtract', 'A subtractor can compare too: if A − B borrows, then A is smaller.']]),
    tour('Where it is used', [['Thermostat', 'Is it warmer than the set temperature?'], ['Sorting', 'Which number comes first?'], ['Address', 'Is this message meant for me?']]),
    rem(['Bigger', "G = AB'."], ['Smaller', "L = A'B."], ['Equal', "E = (A ⊕ B)'."], ['Many bits', 'Start with the first bit. The first difference decides.'])]);

  /* ================= Module 4 ================= */
  plan('memory', [0, 1,
    table('Combinational and sequential', 'Memory is the one big difference.', ['', 'Combinational', 'Sequential'], [['Memory', 'no', 'yes'], ['Feedback', 'no', 'yes'], ['Clock', 'no', 'usually'], ['Example', 'adder', 'counter']]),
    tour('You meet both every day', [['Doorbell', 'Combinational: it rings only while you press it.'], ['TV button', 'Sequential: the same button turns it on or off. It depends on the state.'], ['Lift', 'Sequential: it remembers which floors were called.']]),
    2, tour('Present state and next state', [['Present state', 'What the memory holds now. We write Q.'], ['Next state', 'What it will hold after the clock. We write Q+.'], ['State table', 'It lists Q+ for each input and each Q.']]),
    waves('The clock sets the beat', 'A clock is a steady square wave. All parts of the circuit change together with it.', [['CLK', [0, 1, 0, 1, 0, 1, 0, 1]], ['Q', [0, 1, 1, 0, 0, 1, 1, 0]]]),
    ['Level or edge', s => ['Level: active all the time that the clock is 1.', 'Rising edge: active only at the moment it goes from 0 to 1.', 'Falling edge: active only at the moment it goes from 1 to 0.'][s.k], cycle(3, 2600, s => [W('p', [[0, 1], [2, 1], [2, -1], [5, -1], [5, 1], [7, 1]], 1, { still: 1, c: 'g0' }), O('o', [2, 1.7, 4.7][s.k], -1.4, [5, 2.3, 5.3][s.k], 1.4, 'a'), T('t', 3.5, 2, ['level', 'rising edge', 'falling edge'][s.k], { s: .5, c: 'g1' })])],
    tour('Latch or flip-flop', [['Latch', 'Reacts to a level. While it is enabled, the output can change at any time.'], ['Flip-flop', 'Reacts to an edge. The output changes only once per clock.']]),
    tour('With or without a clock', [['Synchronous', 'Everything changes at the clock. Easy to design and safe.'], ['Asynchronous', 'Changes as soon as an input changes. Fast, but hard to get right.']]),
    rem(['Memory', 'Comes from feeding an output back.'], ['Bistable', 'Two stable states, so it stores one bit.'], ['Q and Q+', 'Now, and after the clock.'], ['Edge', 'Flip-flops change only at an edge.'])]);
  const nand2 = s => { const nd = (a, b) => 1 - (a & b); let q = s.Q, n = s.N; for (let i = 0; i < 4; i++) { q = nd(s.S, n); n = nd(s.R, q); } s.Q = q; s.N = n; };
  plan('latches', [0,
    table('The table of the SR latch', 'Two rows change Q, one keeps it, and one is forbidden.', ['S', 'R', 'Q+', 'Meaning'], [['0', '0', 'Q', 'keep'], ['0', '1', '0', 'reset'], ['1', '0', '1', 'set'], ['1', '1', '–', 'not allowed']]),
    waves('Set and reset over time', 'Q stays the way S or R left it, even after they go back to 0.', [['S', [0, 1, 0, 0, 0, 1, 0, 0]], ['R', [0, 0, 0, 1, 0, 0, 0, 1]], ['Q', [0, 1, 1, 0, 0, 1, 1, 0]]]),
    work('Why S = R = 1 is forbidden', [['S = R = 1', 'Both NOR gates give 0.'], ["Q = Q' = 0", "But Q and Q' should be opposites."], ['Then both go to 0', 'Both gates try to switch to 1 at once.'], ['Who wins?', 'The faster gate. You cannot know the result.']]),
    ['A latch from NAND gates', s => s.S && s.R ? `Both inputs are 1, so it remembers Q = ${s.Q}.` : !s.S && !s.R ? 'Both inputs are 0. This is not allowed here.' : s.S ? "R' = 0 resets Q to 0." : "S' = 0 sets Q to 1.", { in: { S: 1, R: 1 }, names: ["S'", "R'"], st: { Q: 0, N: 1 }, on: nand2, goal: ['set Q with a 0', s => s.Q && !s.N], v: s => [bit('inS', 0, -1.3, s.S, { sub: "S'", side: 'l', tap: 'S' }), bit('inR', 0, 1.3, s.R, { sub: "R'", side: 'l', tap: 'R' }), { k: 'g', id: 'g', x: 3, y: -1.02, op: 'NAND', v: s.Q }, { k: 'g', id: 'h', x: 3, y: 1.02, op: 'NAND', v: s.N }, W('r', [[.45, -1.3], [2.5, -1.3]], s.S), W('s', [[.45, 1.3], [2.5, 1.3]], s.R), W('f1', [[4.5, -1.02], [4.5, -.3], [1.7, .3], [1.7, .74], [2.5, .74]], s.Q), W('f2', [[4.5, 1.02], [4.5, .3], [1.7, -.3], [1.7, -.74], [2.5, -.74]], s.N), W('o1', [[3.84, -1.02], [5.6, -1.02]], s.Q), W('o2', [[3.84, 1.02], [5.6, 1.02]], s.N), lamp('Q', 6.1, -1.02, s.Q, 'Q'), lamp('Qn', 6.1, 1.02, s.N, "Q'")] }],
    1, 2, waves('The D latch is see-through', 'While E is 1, Q follows every change of D. When E goes to 0, Q freezes.', [['E', [0, 1, 1, 1, 0, 0, 1, 0]], ['D', [1, 1, 0, 1, 0, 1, 0, 1]], ['Q', [0, 1, 0, 1, 1, 1, 0, 0]]]),
    work('The equation of the SR latch', [["Q+ = S + R'Q", 'It becomes 1 if it is set, or if it was 1 and is not reset.'], ['S = 1, R = 0: 1', 'Set.'], ['S = 0, R = 1: 0', 'Reset.'], ['S = R = 0: Q', 'Keep.']]),
    tour('What latches are good for', [['Clean button', 'A switch bounces when it is pressed. A latch takes only the first contact.'], ['Holding data', 'A D latch keeps a value on a bus while other things change.']]),
    tour('The weak point', [['See-through', 'During E = 1, any wrong pulse on D goes straight to Q.'], ['Loops', 'If Q feeds back to D, it can change many times.'], ['The cure', 'Flip-flops, which look at D only at an edge.']]),
    rem(['S', 'Set: Q becomes 1.'], ['R', 'Reset: Q becomes 0.'], ['Both 0', 'Keep the old value.'], ['D latch', 'Q follows D while E is 1.'])]);
  plan('flipflops', [0,
    tour('Around the edge, D must be still', [['Setup time', 'D must be steady for a short time before the edge.'], ['Hold time', 'And it must stay steady for a short time after it.'], ['If not', 'Q may hang between 0 and 1 for a while.']]),
    1, 2, 3, 4, table('All four at a glance', 'What Q becomes at the clock edge.', ['Type', 'Inputs', 'Q+'], [['D', 'D', 'D'], ['T', 'T', 'T ⊕ Q'], ['SR', 'S, R', "S + R'Q"], ['JK', 'J, K', "JQ' + K'Q"]]),
    ["Where Q+ = JQ' + K'Q comes from", "A, B, C stand for J, K, Q. The two pairs are AC' and B'C.", m3('1,4,5,6', ["AC'", "B'C"])],
    waves('A JK flip-flop over time', 'There are four rising edges: set, flip, reset and hold.', [['CLK', [0, 1, 0, 1, 0, 1, 0, 1]], ['J', [1, 1, 1, 1, 0, 0, 0, 0]], ['K', [0, 0, 1, 1, 1, 1, 0, 0]], ['Q', [0, 1, 1, 0, 0, 0, 0, 0]]]),
    tour('How to read the symbol', [['Triangle', 'A small triangle at the clock input means edge-triggered.'], ['Ball', 'A ball in front of the triangle means the falling edge.'], ['No triangle', 'Then it is a latch.']]),
    tour('Inputs that do not wait', [['Preset', 'Makes Q = 1 at once, without the clock.'], ['Clear', 'Makes Q = 0 at once. Used to start from a known state.']]),
    tour('Which one to choose', [['D', 'The simplest. Nearly all chips use it.'], ['T', 'Best for counters.'], ['JK', 'It can do everything, but needs two inputs.']]),
    rem(['D', 'Q+ = D.'], ['T', 'Q+ = T ⊕ Q.'], ['SR', "Q+ = S + R'Q, and SR = 0."], ['JK', "Q+ = JQ' + K'Q."])]);
  plan('master', [
    work('The race-around problem', [['J = K = 1', 'A JK latch should flip once.'], ['Clock stays at 1', 'But the new Q comes back while the clock is still 1.'], ['Flip, flip, flip', 'So it flips again and again.'], ['Unknown', 'When the clock ends, nobody knows where it stopped.']]),
    waves('What it looks like', 'While the clock is 1, Q keeps changing. This is the race.', [['CLK', [0, 1, 1, 1, 1, 0, 0, 0]], ['Q', [0, 1, 0, 1, 0, 0, 0, 0]]]),
    0, table('Two phases', 'At any moment, exactly one of the two is open.', ['Clock', 'Master', 'Slave', 'Q'], [['1', 'open', 'closed', 'stays'], ['0', 'closed', 'open', 'changes']]),
    work('One clock, step by step', [['Clock = 1', 'The master takes the new value.'], ['Q is still old', 'The slave is closed, so nothing changes outside.'], ['Clock falls', 'The master closes and the slave opens.'], ['Q is new', 'The new value cannot get back to the master, because it is closed.']]),
    1, tour('Built from parts you know', [['Master', 'A latch that is enabled by the clock.'], ['NOT gate', 'It turns the clock over for the second latch.'], ['Slave', 'A latch that is enabled by the turned clock.']]),
    waves('A JK master-slave with J = K = 1', 'Q changes only when the clock falls: once per cycle.', [['CLK', [0, 1, 0, 1, 0, 1, 0, 1]], ['M', [0, 1, 1, 0, 0, 1, 1, 0]], ['Q', [0, 0, 1, 1, 0, 0, 1, 1]]]),
    tour('Three ways to stop the race', [['Short pulse', 'Make the clock pulse shorter than the gate delay. This is hard to do.'], ['Master-slave', 'Two latches that are never open together.'], ['Edge trigger', 'Look at the input only at the edge. This is what chips use today.']]),
    rem(['Race', 'A JK latch with J = K = 1 flips again and again while the clock is 1.'], ['Master', 'Open while the clock is 1.'], ['Slave', 'Open while the clock is 0.'], ['Result', 'Q changes once per cycle.'])]);
  plan('conversion', [
    work('The recipe', [['1. Wanted table', 'Write Q+ for the flip-flop you want.'], ['2. Excitation', 'For each change of Q, note the inputs of the one you have.'], ['3. K-maps', 'One map for each input that you have.'], ['4. Gates', 'Put the gates in front of the flip-flop.']]),
    0, 1, ['The map for R', 'The same table gives R. It is 1 in cells 3 and 7: R = BC, which means KQ.', m3('3,7', ['BC'], { xs: '0,2' })], 2,
    work('D from SR', [['D = 1 → set', 'Q+ must be 1, so S = 1 and R = 0.'], ['D = 0 → reset', 'Q+ must be 0, so S = 0 and R = 1.'], ["S = D, R = D'", 'One NOT gate.']]),
    work('T from SR', [['T = 1, Q = 0 → set', 'It must turn to 1.'], ['T = 1, Q = 1 → reset', 'It must turn to 0.'], ["S = TQ', R = TQ", 'Two AND gates and the feedback from Q.']]),
    3, 4, work('D from T', [['Flip if D ≠ Q', 'T must be 1 only when Q has to change.'], ['T = D ⊕ Q', 'One XOR gate.']]),
    work('D from JK', [['D = 1 → J = 1, K = 0', 'Set.'], ['D = 0 → J = 0, K = 1', 'Reset.'], ["J = D, K = D'", 'One NOT gate, just like SR.']]),
    table('All in one table', 'The gates to put in front.', ['Have', 'Want D', 'Want T'], [['SR', "S = D, R = D'", "S = TQ', R = TQ"], ['JK', "J = D, K = D'", 'J = K = T'], ['D', 'nothing', 'D = T ⊕ Q'], ['T', 'T = D ⊕ Q', 'nothing']]),
    rem(['Excitation', 'Read the table backwards: from Q and Q+ to the inputs.'], ['Xs', 'The Xs in the table make the maps easy.'], ['Feedback', 'Q often goes back into the gates in front.'])]);

  /* ================= Module 5 ================= */
  const gap = v => str(v, 3).split('').join(' ');
  plan('shift', [
    tour('What a register is', [['Flip-flops', 'One for each bit, all with the same clock.'], ['Store', 'A 4-bit register keeps one 4-bit number.'], ['Shift', 'If each output feeds the next input, the bits move along.']]),
    0, table('The same as a table', 'The bits 1, 0, 1, 1 go in at Q3, one at each clock.', ['Clock', 'In', 'Q3', 'Q2', 'Q1', 'Q0'], [['0', '–', '0', '0', '0', '0'], ['1', '1', '1', '0', '0', '0'], ['2', '0', '0', '1', '0', '0'], ['3', '1', '1', '0', '1', '0'], ['4', '1', '1', '1', '0', '1']]),
    waves('And as waves', 'Each output repeats the one before it, one clock later.', [['In', [1, 0, 1, 1, 0, 0, 0, 0]], ['Q3', [0, 1, 0, 1, 1, 0, 0, 0]], ['Q2', [0, 0, 1, 0, 1, 1, 0, 0]], ['Q1', [0, 0, 0, 1, 0, 1, 1, 0]]]),
    1, 2, 3, table('How many clocks for 4 bits?', 'Serial is slow but needs one wire. Parallel is fast but needs four.', ['Type', 'To load', 'To read'], [['SISO', '4', '4'], ['SIPO', '4', 'at once'], ['PISO', '1', '4'], ['PIPO', '1', 'at once']]),
    work('Shifting is multiplying', [['0011 = 3', 'Start with 3.'], ['0110 = 6', 'One place to the left: times 2.'], ['1100 = 12', 'Again: times 2.'], ['Right: ÷ 2', 'One place to the right halves the number.']]),
    work('A shift register as a delay', [['8 stages, 1 MHz', 'One clock takes 1 microsecond.'], ['8 × 1 µs', 'A bit needs 8 clocks to pass through.'], ['8 µs', 'So the signal comes out 8 microseconds later.']]),
    tour('Where they are used', [['Serial cable', 'A PISO sends the bits one by one, and a SIPO puts them together again.'], ['LED display', 'A few wires can control hundreds of lights.'], ['Arithmetic', 'Multiply by shifting and adding.']]),
    rem(['Serial', 'One bit per clock.'], ['Parallel', 'All bits in one clock.'], ['Left', 'Times 2.'], ['Right', 'Divided by 2.'])]);
  plan('universal2', [0,
    work('Shift right: 1011 with D = 0', [['1011', 'The present state.'], ['0 → 101 → 1', 'Every bit moves right. The last one falls out.'], ['0101', 'The new bit is on the left.']]),
    work('Shift left: 1011 with D = 0', [['1011', 'The same state again.'], ['1 ← 011 ← 0', 'Every bit moves left. The first one falls out.'], ['0110', 'The new bit is on the right.']]),
    two('How one stage chooses', 'P is the left neighbour and N the right one. L chooses which bit this stage takes next.', { P: 1, N: 0, L: 0 }, ['P', 'N', 'L'], ['take a 1 from N', on('N', 'L')]),
    1, table('The four modes', 'The select bits S1 S0 go to every multiplexer.', ['S1 S0', 'Mode', 'Next Q3 to Q0'], [['0 0', 'hold', 'Q3 Q2 Q1 Q0'], ['0 1', 'shift right', 'D Q3 Q2 Q1'], ['1 0', 'shift left', 'Q2 Q1 Q0 D'], ['1 1', 'load', 'P3 P2 P1 P0']]),
    tour('What is inside', [['4 flip-flops', 'One for each bit.'], ['4 multiplexers', 'Each is 4 to 1, in front of one flip-flop.'], ['Mux input 0', 'Its own Q, to hold the value.'], ['Inputs 1 and 2', 'The neighbours, to shift.'], ['Mux input 3', 'The parallel input, to load.']]),
    work('A program for the register', [['11: load 1010', 'Put a number in.'], ['01, D = 1: 1101', 'Shift right.'], ['00: 1101', 'Hold: nothing changes.'], ['10, D = 0: 1010', 'Shift left.']]),
    tour('Rotate', [['Normal shift', 'The bit at the end is lost.'], ['Rotate', 'The bit at the end goes back in at the other side. Nothing is lost.']]),
    tour('The 74194 chip', [['4 bits', 'A universal shift register in one chip.'], ['S1, S0', 'The same four modes as here.'], ['Clear', 'An extra input sets all bits to 0 at once.']]),
    rem(['01', 'Shift right.'], ['10', 'Shift left.'], ['11', 'Load in parallel.'], ['00', 'Hold.'])]);
  plan('ripple', [
    tour('What a counter is', [['Flip-flops', 'Together they hold a number.'], ['Clock', 'Each pulse makes the number go up by one.'], ['Asynchronous', 'Only the first flip-flop sees the clock itself.']]),
    0, table('Eight states', 'After 111 it starts again at 000.', ['Clock', 'Q2 Q1 Q0', 'Count'], range(9).map(i => [i, gap(i % 8), i % 8]), { ms: 1200 }),
    1, work('A counter divides the frequency', [['CLK: 800 Hz', 'The input.'], ['Q0: 400 Hz', 'Half as fast.'], ['Q1: 200 Hz', 'Half again.'], ['Q2: 100 Hz', 'Three flip-flops divide by 8.']]),
    2, work('How fast can it go?', [['1 flip-flop: 10 ns', 'The delay of each stage.'], ['4 stages: 40 ns', 'In the worst case, the change has to pass through all of them.'], ['1 / 40 ns = 25 MHz', 'A faster clock would come before the count is ready.']]),
    table('Counting down', "Use Q' as the clock of the next stage, and it counts backwards.", ['Clock', 'Q2 Q1 Q0', 'Count'], range(8).map(i => [i, gap((8 - i) % 8), (8 - i) % 8]), { ms: 1200 }),
    work('How many flip-flops?', [['n flip-flops', 'They have 2ⁿ states.'], ['n = 3: 0 to 7', 'Eight states.'], ['n = 4: 0 to 15', 'Sixteen states.'], ['To count to 100: 7', '2⁷ = 128 is the first power of 2 above 100.']]),
    tour('Good and bad', [['Simple', 'It needs no extra gates.'], ['Slow', 'The delay grows with every stage.'], ['Glitches', 'Wrong counts appear for a moment while the change ripples.']]),
    rem(['Ripple', 'Each output is the clock of the next stage.'], ['÷ 2', 'Every stage halves the frequency.'], ['Delay', 'n stages mean n times the delay.'], ['2ⁿ', 'n flip-flops give 2ⁿ states.'])]);
  plan('sync', [
    table('Ripple or synchronous?', 'With one clock for all, every bit changes at the same moment.', ['', 'Ripple', 'Synchronous'], [['Clock', 'to the first', 'to all'], ['Delay', 'adds up', 'one stage'], ['Glitches', 'yes', 'no'], ['Gates', 'none', 'some']]),
    0, 1, ['The map for T1', 'T1 is 1 whenever Q0 is 1. With C standing for Q0: T1 = C.', m3('1,3,5,7', ['C'])], 2, 3,
    work('Add a fourth bit', [['T0 = 1', 'The first bit always flips.'], ['T1 = Q0', 'The second flips after a 1.'], ['T2 = Q1Q0', 'The third flips after 11.'], ['T3 = Q2Q1Q0', 'A bit flips when all lower bits are 1.']]),
    work('Why it is faster', [['Flip-flop: 10 ns', 'All of them switch at the same time.'], ['AND gate: 5 ns', 'Then the gates get ready for the next clock.'], ['1 / 15 ns = 67 MHz', 'More bits hardly slow it down.']]),
    ['The same counter with D flip-flops', "Now each input is the next state itself. For the first bit: D2 = A'BC + AB' + AC'.", m3('3,4,5,6', ["A'BC", "AB'", "AC'"])],
    work('Count down instead', [["T1 = Q0'", 'The second bit flips after a 0.'], ["T2 = Q1'Q0'", 'The third flips after 00.'], ['Use the bars', "Just take Q' in place of Q."]]),
    tour('States that are not used', [['The problem', 'A counter with 6 states has 2 codes left over. What if it lands there?'], ["Don't care", 'You can use them as Xs, which makes the gates smaller.'], ['Safe', 'Or send them back to 000, so the counter always recovers.']]),
    rem(['States', 'Draw them first.'], ['Excitation', 'Which inputs make each change?'], ['K-map', 'One for each flip-flop input.'], ['One clock', 'All bits change together.'])]);
  plan('modn', [0,
    table('How many flip-flops for N?', 'Take the smallest n with 2ⁿ ≥ N.', ['Mod', 'Flip-flops', 'Not used'], [['5', '3', '3'], ['6', '3', '2'], ['10', '4', '6'], ['12', '4', '4'], ['60', '6', '4']]),
    1, work('Design a mod-5 counter', [['3 flip-flops', '2³ = 8 is enough for 5.'], ['Reset at 101', 'The first state that must not appear is 5.'], ['Q2 = 1 and Q0 = 1', 'No earlier state has both.'], ["Clear = (Q2Q0)'", 'One NAND gate.']]),
    table('The mod-5 count', 'State 101 lasts only for an instant.', ['Clock', 'Q2 Q1 Q0', 'Count'], range(6).map(i => [i, gap(i % 5), i % 5])),
    work('A decade counter', [['Mod 10', 'It counts 0 to 9, one decimal digit.'], ['Reset at 1010', 'That is ten.'], ["Clear = (Q3Q1)'", 'Q3 and Q1 are both 1 for the first time at ten.'], ['BCD', 'Each count is a BCD digit, so it can drive a display.']]),
    work('Put counters in a row', [['Mod 10 → mod 6', 'The first one clocks the second.'], ['10 × 6 = 60', 'The states multiply.'], ['00 to 59', 'This counts the seconds of a clock.']]),
    tour('A digital clock', [['Seconds', 'Mod 10 and mod 6.'], ['Minutes', 'Mod 10 and mod 6 again.'], ['Hours', 'Mod 24, or mod 12.']]),
    tour('Two ways to reset', [['At once', 'The clear input works without the clock. Detect N. There is a very short glitch.'], ['At the clock', 'A synchronous clear waits for the edge. Detect N − 1. There is no glitch.']]),
    work('Dividing a frequency', [['Input 50 Hz', 'From the mains.'], ['Mod 50', 'One output pulse for every 50 inputs.'], ['1 Hz', 'One pulse per second.']]),
    rem(['Mod N', 'N states, from 0 to N − 1.'], ['n', 'The smallest n with 2ⁿ ≥ N.'], ['Reset', 'Detect N with a NAND and clear.'], ['In a row', 'The mods multiply.'])]);
  plan('ring', [0,
    table('The four ring states', 'One 1 goes round and round.', ['Clock', 'Q0', 'Q1', 'Q2', 'Q3'], range(5).map(i => [i, ...range(4).map(q => +(q === i % 4))])),
    waves('Four signals, one after the other', 'Each output is on for one clock. This is useful to control steps in turn.', range(4).map(q => ['Q' + q, range(8).map(i => +(i % 4 === q))])),
    1, 2, table('The eight Johnson states', 'Fill up with 1s, then fill up with 0s.', ['Clock', 'Q0', 'Q1', 'Q2', 'Q3'], range(8).map(i => [i, ...S.John(i)]), { ms: 1200 }),
    waves('Johnson waves', 'All four outputs have the same shape, each one clock later.', range(4).map(q => ['Q' + q, range(8).map(i => S.John(i)[q])])),
    table('How many states?', 'With n flip-flops.', ['Counter', 'States', 'n = 4'], [['Binary', '2ⁿ', '16'], ['Johnson', '2n', '8'], ['Ring', 'n', '4']]),
    work('Reading the state', [['Ring: no gates', 'Each state has its own output.'], ['Johnson: 2-input ANDs', "Two bits are enough to recognise each state, such as Q0Q1'."], ['Binary: 4-input ANDs', 'Here every bit counts.']]),
    tour('They must start correctly', [['Ring', 'It needs exactly one 1. If it starts at 0000, it stays there for ever.'], ['Johnson', 'It starts at 0000. A wrong state would run in a loop of its own.'], ['The cure', 'Use preset and clear at the start.']]),
    tour('Where they are used', [['Traffic lights', 'Each light has its turn.'], ['Stepper motor', 'The coils are switched on one after the other.'], ['Control unit', 'Step 1, step 2, step 3 of an instruction.']]),
    rem(['Ring', 'The last output goes to the first input: n states.'], ['Johnson', 'The last output is turned over first: 2n states.'], ['No decoding', 'A ring counter needs no extra gates to read it.'])]);
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof self !== 'undefined' ? self : this);
